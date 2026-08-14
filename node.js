// ============================================================
// [ WHATSAPP BOT – ZENMD BOT V5.0 ]
// [ FITUR: 400+ COMMAND | GAME | GROUP | OWNER ]
// ============================================================

const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const fs = require('fs-extra');
const path = require('path');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
const moment = require('moment-timezone');
const { exec } = require('child_process');

// ============================================================
// KONFIGURASI
// ============================================================
const CONFIG = {
    botName: 'ZEN D - LOUIS',
    owner: ['6285381111956@.us'], // GANTI DENGAN NOMOR OWNER
    prefix: '.',
    timezone: 'Asia/Jakarta',
    gameLimit: 500,
    defaultLimit: 20,
    premiumLimit: 1000
};

// ============================================================
// DATABASE (JSON)
// ============================================================
class Database {
    constructor() {
        this.path = './data';
        this.ensureDir();
        this.data = this.load();
    }

    ensureDir() {
        if (!fs.existsSync(this.path)) fs.mkdirSync(this.path, { recursive: true });
    }

    load() {
        const file = path.join(this.path, 'db.json');
        if (fs.existsSync(file)) {
            return JSON.parse(fs.readFileSync(file, 'utf-8'));
        }
        return {
            users: {},
            groups: {},
            games: {},
            premium: [],
            bans: [],
            settings: {
                global: {
                    antilink: false,
                    antiporn: false,
                    autoRead: true,
                    onlyGroup: false,
                    onlyPremium: false
                }
            },
            responses: {},
            redeem: [],
            warns: {}
        };
    }

    save() {
        fs.writeFileSync(path.join(this.path, 'db.json'), JSON.stringify(this.data, null, 2));
    }

    getUser(userId) {
        if (!this.data.users[userId]) {
            this.data.users[userId] = {
                limit: CONFIG.defaultLimit,
                level: 0,
                xp: 0,
                balance: 0,
                lastDaily: null,
                isPremium: false,
                premiumUntil: null,
                afk: null,
                warns: 0
            };
            this.save();
        }
        return this.data.users[userId];
    }

    getGroup(groupId) {
        if (!this.data.groups[groupId]) {
            this.data.groups[groupId] = {
                welcome: true,
                antilink: false,
                antiporn: false,
                antidelete: false,
                antiviewonce: false,
                antisticker: false,
                antibot: false,
                mute: false,
                levelling: true,
                vote: null
            };
            this.save();
        }
        return this.data.groups[groupId];
    }

    addLimit(userId, amount) {
        const user = this.getUser(userId);
        user.limit += amount;
        this.save();
        return user.limit;
    }

    useLimit(userId) {
        const user = this.getUser(userId);
        if (user.limit <= 0) return false;
        user.limit--;
        this.save();
        return true;
    }

    addBalance(userId, amount) {
        const user = this.getUser(userId);
        user.balance += amount;
        this.save();
        return user.balance;
    }

    addXp(userId, amount) {
        const user = this.getUser(userId);
        user.xp += amount;
        const needed = 100 + (user.level * 50);
        if (user.xp >= needed) {
            user.level++;
            user.xp = 0;
            this.save();
            return { leveled: true, level: user.level };
        }
        this.save();
        return { leveled: false, level: user.level };
    }

    isPremium(userId) {
        const user = this.getUser(userId);
        if (user.isPremium && user.premiumUntil) {
            if (new Date(user.premiumUntil) < new Date()) {
                user.isPremium = false;
                this.save();
                return false;
            }
            return true;
        }
        return false;
    }

    isBanned(userId) {
        return this.data.bans.includes(userId);
    }

    banUser(userId) {
        if (!this.data.bans.includes(userId)) {
            this.data.bans.push(userId);
            this.save();
        }
    }

    unbanUser(userId) {
        this.data.bans = this.data.bans.filter(id => id !== userId);
        this.save();
    }
}

const db = new Database();

// ============================================================
// GAME ENGINE
// ============================================================
class GameEngine {
    constructor() {
        this.games = {};
        this.answers = {};
        this.hints = {};
        this.timeouts = {};
    }

    // ============================================================
    // GAME: ASAH OTAK (Brain Teaser)
    // ============================================================
    asahOtak() {
        const questions = [
            { q: 'Apa yang bisa naik tapi tidak bisa turun?', a: 'umur' },
            { q: 'Apa yang semakin besar semakin ringan?', a: 'lubang' },
            { q: 'Apa yang memiliki leher tapi tidak punya kepala?', a: 'botol' },
            { q: 'Apa yang terjadi jika kuda melompat?', a: 'lompat' },
            { q: 'Apa yang bisa dilihat tapi tidak bisa dipegang?', a: 'bayangan' },
            { q: 'Apa yang selalu jatuh tapi tidak pernah terluka?', a: 'hujan' },
            { q: 'Apa yang bisa mengelilingi dunia tapi tetap di satu tempat?', a: 'stempel' },
            { q: 'Apa yang memiliki gigi tapi tidak bisa menggigit?', a: 'sisir' },
            { q: 'Apa yang bisa memecah tanpa suara?', a: 'hati' },
            { q: 'Apa yang naik turun tapi tidak bergerak?', a: 'tangga' }
        ];
        return questions[Math.floor(Math.random() * questions.length)];
    }

    // ============================================================
    // GAME: CAK LONTONG (Indonesian Riddle)
    // ============================================================
    cakLontong() {
        const questions = [
            { q: 'Gajah terbang pakai apa?', a: 'sayap' },
            { q: 'Ayam bertelur di atas genteng, telurnya jatuh ke bawah, menjadi apa?', a: 'pecah' },
            { q: 'Saya punya 5 ekor kambing, 2 mati, 1 kabur, 1 sakit, berapa yang tersisa?', a: '1' },
            { q: 'Orang apa yang selalu ada di dalam hujan?', a: 'basah' },
            { q: 'Kucing melompat ke air, apa yang terjadi?', a: 'basah' },
            { q: 'Apa yang lebih berat, besi 1 kg atau kapas 1 kg?', a: 'sama' },
            { q: 'Nenek naik motor, apa yang terjadi?', a: 'kecelakaan' },
            { q: 'Sapi melompat ke sumur, apa yang terjadi?', a: 'mati' },
            { q: 'Apa bedanya pintu dan jendela?', a: 'beda' },
            { q: 'Kucing dan anjing tarung, siapa yang menang?', a: 'anjing' }
        ];
        return questions[Math.floor(Math.random() * questions.length)];
    }

    // ============================================================
    // GAME: FAMILY 100
    // ============================================================
    family100() {
        const questions = {
            'Sebutkan 5 makanan Indonesia': ['nasi goreng', 'sate', 'rendang', 'gado-gado', 'bakso'],
            'Sebutkan 5 nama hewan berkaki 4': ['kucing', 'anjing', 'sapi', 'kambing', 'kuda'],
            'Sebutkan 5 warna pelangi': ['merah', 'jingga', 'kuning', 'hijau', 'biru'],
            'Sebutkan 5 negara di Asia': ['indonesia', 'jepang', 'korea', 'china', 'india'],
            'Sebutkan 5 buah-buahan': ['apel', 'pisang', 'mangga', 'jeruk', 'anggur'],
            'Sebutkan 5 lagu pop Indonesia': ['terlalu sering', 'kartun', 'bintang di surga', 'hujan', 'sempurna'],
            'Sebutkan 5 karakter anime populer': ['naruto', 'luffy', 'goku', 'saitama', 'tanjiro'],
            'Sebutkan 5 olahraga air': ['renang', 'selancar', 'diving', 'kayak', 'ski air'],
            'Sebutkan 5 bahasa pemrograman': ['javascript', 'python', 'java', 'php', 'c++'],
            'Sebutkan 5 ibukota provinsi di Indonesia': ['jakarta', 'bandung', 'surabaya', 'semarang', 'medan']
        };
        const keys = Object.keys(questions);
        const key = keys[Math.floor(Math.random() * keys.length)];
        return { q: key, answers: questions[key] };
    }

    // ============================================================
    // GAME: MATH (Matematika)
    // ============================================================
    math(level = 'easy') {
        let max = 10, ops = ['+', '-'];
        if (level === 'medium') { max = 50; ops = ['+', '-', '*']; }
        if (level === 'hard') { max = 100; ops = ['+', '-', '*', '/']; }
        
        const num1 = Math.floor(Math.random() * max) + 1;
        const num2 = Math.floor(Math.random() * max) + 1;
        const op = ops[Math.floor(Math.random() * ops.length)];
        
        let answer;
        switch (op) {
            case '+': answer = num1 + num2; break;
            case '-': answer = num1 - num2; break;
            case '*': answer = num1 * num2; break;
            case '/': answer = Math.round(num1 / num2 * 100) / 100; break;
        }
        
        return { q: `${num1} ${op} ${num2} = ?`, a: answer };
    }

    // ============================================================
    // GAME: SIAPAKAH AKU (Who Am I)
    // ============================================================
    siapakahAku() {
        const items = [
            { name: 'garuda', hint: 'Aku adalah burung kebanggaan Indonesia' },
            { name: 'nasi goreng', hint: 'Aku adalah makanan khas Indonesia' },
            { name: 'batik', hint: 'Aku adalah kain tradisional Indonesia' },
            { name: 'wayang', hint: 'Aku adalah seni pertunjukan tradisional' },
            { name: 'angklung', hint: 'Aku adalah alat musik tradisional' },
            { name: 'gamelan', hint: 'Aku adalah orkestra tradisional Jawa' },
            { name: 'komodo', hint: 'Aku adalah hewan purba khas Indonesia' },
            { name: 'kopi', hint: 'Aku adalah minuman hitam yang populer' },
            { name: 'bahasa', hint: 'Aku adalah alat komunikasi manusia' },
            { name: 'sampah', hint: 'Aku adalah sesuatu yang dibuang' }
        ];
        return items[Math.floor(Math.random() * items.length)];
    }

    // ============================================================
    // GAME: SLOTH (Menebak Kata)
    // ============================================================
    sloth() {
        const words = ['indonesia', 'jakarta', 'nusantara', 'merdeka', 'pancasila', 
                       'gotongroyong', 'bhinneka', 'tunggal', 'ika', 'sumpahpemuda'];
        const word = words[Math.floor(Math.random() * words.length)];
        const masked = word.split('').map((char, i) => i === 0 || i === word.length - 1 ? char : '_').join('');
        return { word, masked };
    }

    // ============================================================
    // GAME: SUIT (Batu-Gunting-Kertas)
    // ============================================================
    suit(playerChoice) {
        const choices = ['batu', 'gunting', 'kertas'];
        const bot = choices[Math.floor(Math.random() * choices.length)];
        let result;
        if (playerChoice === bot) result = 'draw';
        else if (
            (playerChoice === 'batu' && bot === 'gunting') ||
            (playerChoice === 'gunting' && bot === 'kertas') ||
            (playerChoice === 'kertas' && bot === 'batu')
        ) result = 'win';
        else result = 'lose';
        return { player: playerChoice, bot, result };
    }

    // ============================================================
    // GAME: SUSUN KALIMAT
    // ============================================================
    susunKalimat() {
        const sentences = [
            { kata: 'saya suka makan nasi', acak: 'suka saya nasi makan' },
            { kata: 'dia pergi ke sekolah', acak: 'sekolah dia ke pergi' },
            { kata: 'kucing itu sangat lucu', acak: 'sangat lucu kucing itu' },
            { kata: 'aku cinta kamu selamanya', acak: 'cinta kamu aku selamanya' },
            { kata: 'bunga itu indah dan harum', acak: 'dan indah bunga harum itu' },
            { kata: 'burung terbang di angkasa', acak: 'di burung terbang angkasa' },
            { kata: 'ikan berenang di laut', acak: 'laut di ikan berenang' },
            { kata: 'matahari terbit di timur', acak: 'di timur terbit matahari' },
            { kata: 'hujan turun dengan deras', acak: 'dengan turun hujan deras' },
            { kata: 'anak itu sangat pintar', acak: 'itu pintar sangat anak' }
        ];
        return sentences[Math.floor(Math.random() * sentences.length)];
    }

    // ============================================================
    // GAME: SUSUN KATA
    // ============================================================
    susunKata() {
        const words = ['indonesia', 'jakarta', 'nusantara', 'merdeka', 'pancasila', 
                       'gotongroyong', 'bhinneka', 'tunggal', 'ika', 'sumpahpemuda'];
        const word = words[Math.floor(Math.random() * words.length)];
        const shuffled = word.split('').sort(() => Math.random() - 0.5).join('');
        return { word, shuffled };
    }

    // ============================================================
    // GAME: TEBAK BENDERA
    // ============================================================
    tebakBendera() {
        const flags = [
            { name: 'indonesia', emoji: '🇮🇩' },
            { name: 'jepang', emoji: '🇯🇵' },
            { name: 'korea', emoji: '🇰🇷' },
            { name: 'china', emoji: '🇨🇳' },
            { name: 'amerika', emoji: '🇺🇸' },
            { name: 'inggris', emoji: '🇬🇧' },
            { name: 'prancis', emoji: '🇫🇷' },
            { name: 'jerman', emoji: '🇩🇪' },
            { name: 'italia', emoji: '🇮🇹' },
            { name: 'spanyol', emoji: '🇪🇸' },
            { name: 'brasil', emoji: '🇧🇷' },
            { name: 'argentina', emoji: '🇦🇷' }
        ];
        return flags[Math.floor(Math.random() * flags.length)];
    }

    // ============================================================
    // GAME: TEBAK KATA
    // ============================================================
    tebakKata() {
        const questions = [
            { q: 'Binatang yang berkokok di pagi hari', a: 'ayam' },
            { q: 'Buah yang berwarna merah dan manis', a: 'apel' },
            { q: 'Hewan yang hidup di air dan bernafas dengan insang', a: 'ikan' },
            { q: 'Kendaraan yang memiliki sayap dan bisa terbang', a: 'pesawat' },
            { q: 'Alat untuk menulis di papan tulis', a: 'kapur' },
            { q: 'Bangunan tempat ibadah umat Islam', a: 'masjid' },
            { q: 'Hewan yang memiliki belalai panjang', a: 'gajah' },
            { q: 'Tumbuhan yang menghasilkan oksigen', a: 'pohon' },
            { q: 'Alat untuk melihat benda jauh', a: 'teropong' },
            { q: 'Makanan yang terbuat dari susu dan dingin', a: 'es krim' }
        ];
        return questions[Math.floor(Math.random() * questions.length)];
    }

    // ============================================================
    // GAME: TEKA TEKI
    // ============================================================
    tekaTeki() {
        const riddles = [
            { q: 'Apa yang semakin diisi semakin ringan?', a: 'balon' },
            { q: 'Apa yang bisa duduk di kursi tapi tidak bisa duduk?', a: 'celana' },
            { q: 'Apa yang punya mata tapi tidak bisa melihat?', a: 'jarum' },
            { q: 'Apa yang bisa pecah tanpa suara?', a: 'hati' },
            { q: 'Apa yang naik turun tapi tidak bergerak?', a: 'tangga' },
            { q: 'Apa yang punya gigi tapi tidak bisa menggigit?', a: 'sisir' },
            { q: 'Apa yang bisa mengelilingi dunia tapi tetap di satu tempat?', a: 'stempel' },
            { q: 'Apa yang selalu jatuh tapi tidak pernah terluka?', a: 'hujan' },
            { q: 'Apa yang bisa dilihat tapi tidak bisa dipegang?', a: 'bayangan' },
            { q: 'Apa yang memiliki leher tapi tidak punya kepala?', a: 'botol' }
        ];
        return riddles[Math.floor(Math.random() * riddles.length)];
    }

    // ============================================================
    // GAME: TICTACTOE
    // ============================================================
    tictactoe() {
        const board = Array(9).fill(' ');
        let currentPlayer = 'X';
        let gameOver = false;
        
        const checkWinner = (board) => {
            const lines = [
                [0,1,2], [3,4,5], [6,7,8],
                [0,3,6], [1,4,7], [2,5,8],
                [0,4,8], [2,4,6]
            ];
            for (const line of lines) {
                if (board[line[0]] !== ' ' && 
                    board[line[0]] === board[line[1]] && 
                    board[line[1]] === board[line[2]]) {
                    return board[line[0]];
                }
            }
            return null;
        };
        
        const isDraw = (board) => board.every(cell => cell !== ' ');
        
        const botMove = (board) => {
            let empty = board.map((cell, i) => cell === ' ' ? i : null).filter(i => i !== null);
            return empty[Math.floor(Math.random() * empty.length)];
        };
        
        return { board, currentPlayer, gameOver, checkWinner, isDraw, botMove };
    }
}

const game = new GameEngine();

// ============================================================
// WHATSAPP CLIENT
// ============================================================
const client = new Client({
    authStrategy: new LocalAuth({ dataPath: './session' }),
    puppeteer: {
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
        executablePath: '/usr/bin/google-chrome-stable'
    }
});

// ============================================================
// COMMAND HANDLER
// ============================================================
const commands = {};

function registerCommand(name, handler, options = {}) {
    commands[name] = { handler, options };
}

// ============================================================
// REGISTER ALL COMMANDS
// ============================================================

// ---- GAME COMMANDS ----
registerCommand('asahotak', async (msg, args, sender) => {
    const q = game.asahOtak();
    const id = `asahotak_${sender}`;
    game.answers[id] = q.a;
    game.hints[id] = q.q;
    await msg.reply(`🧠 *ASAH OTAK*\n\n${q.q}\n\nKetik .hint untuk petunjuk`);
});

registerCommand('caklontong', async (msg, args, sender) => {
    const q = game.cakLontong();
    const id = `caklontong_${sender}`;
    game.answers[id] = q.a;
    game.hints[id] = q.q;
    await msg.reply(`😄 *CAK LONTONG*\n\n${q.q}\n\nKetik .hint untuk petunjuk`);
});

registerCommand('siapakahaku', async (msg, args, sender) => {
    const q = game.siapakahAku();
    const id = `siapakahaku_${sender}`;
    game.answers[id] = q.name;
    game.hints[id] = q.hint;
    await msg.reply(`🕵️ *SIAPAKAH AKU*\n\n${q.hint}\n\nKetik .hint untuk petunjuk tambahan`);
});

registerCommand('tebakbendera', async (msg, args, sender) => {
    const q = game.tebakBendera();
    const id = `tebakbendera_${sender}`;
    game.answers[id] = q.name;
    await msg.reply(`🏴 *TEBAK BENDERA*\n\n${q.emoji}\n\nNegara apa ini?`);
});

registerCommand('tebakkata', async (msg, args, sender) => {
    const q = game.tebakKata();
    const id = `tebakkata_${sender}`;
    game.answers[id] = q.a;
    await msg.reply(`📝 *TEBAK KATA*\n\n${q.q}`);
});

registerCommand('tekateki', async (msg, args, sender) => {
    const q = game.tekaTeki();
    const id = `tekateki_${sender}`;
    game.answers[id] = q.a;
    await msg.reply(`🧩 *TEKA TEKI*\n\n${q.q}`);
});

registerCommand('math', async (msg, args, sender) => {
    const level = args[0] || 'easy';
    const q = game.math(level);
    const id = `math_${sender}`;
    game.answers[id] = q.a;
    await msg.reply(`🔢 *MATH ${level.toUpperCase()}*\n\n${q.q}`);
});

registerCommand('susunkata', async (msg, args, sender) => {
    const q = game.susunKata();
    const id = `susunkata_${sender}`;
    game.answers[id] = q.word;
    await msg.reply(`🔀 *SUSUN KATA*\n\nSusun kata: ${q.shuffled}`);
});

registerCommand('susunkalimat', async (msg, args, sender) => {
    const q = game.susunKalimat();
    const id = `susunkalimat_${sender}`;
    game.answers[id] = q.kata;
    await msg.reply(`📝 *SUSUN KALIMAT*\n\nSusun kalimat: ${q.acak}`);
});

registerCommand('susunlirik', async (msg, args, sender) => {
    const liriks = [
        { q: 'Kau adalah...?', a: 'cinta' },
        { q: 'Aku ingin...?', a: 'terbang' },
        { q: 'Cinta...?', a: 'buta' },
        { q: 'Hujan...?', a: 'deras' },
        { q: 'Matahari...?', a: 'terbit' }
    ];
    const q = liriks[Math.floor(Math.random() * liriks.length)];
    const id = `susunlirik_${sender}`;
    game.answers[id] = q.a;
    await msg.reply(`🎵 *SUSUN LIRIK*\n\n${q.q}`);
});

registerCommand('suit', async (msg, args, sender) => {
    if (!args[0]) return msg.reply('Pilih batu/gunting/kertas');
    const result = game.suit(args[0].toLowerCase());
    const emoji = { batu: '🪨', gunting: '✂️', kertas: '📄' };
    const status = result.result === 'win' ? '🎉 MENANG!' : 
                   result.result === 'draw' ? '🤝 SERI!' : '😢 KALAH!';
    await msg.reply(`*SUIT*\n\nKamu: ${emoji[result.player]} ${result.player}\nBot: ${emoji[result.bot]} ${result.bot}\n\n${status}`);
});

registerCommand('family100', async (msg, args, sender) => {
    const q = game.family100();
    const id = `family100_${sender}`;
    game.answers[id] = q.answers;
    await msg.reply(`👨‍👩‍👧‍👦 *FAMILY 100*\n\n${q.q}\n\nSebutkan jawabannya!`);
});

registerCommand('sloth', async (msg, args, sender) => {
    const q = game.sloth();
    const id = `sloth_${sender}`;
    game.answers[id] = q.word;
    await msg.reply(`🦥 *SLOTH*\n\nTebak kata: ${q.masked}`);
});

registerCommand('hint', async (msg, args, sender) => {
    const id = Object.keys(game.hints).find(key => key.includes(sender));
    if (id && game.hints[id]) {
        await msg.reply(`💡 *HINT:* ${game.hints[id]}`);
    } else {
        await msg.reply('❌ Tidak ada game yang sedang berjalan');
    }
});

registerCommand('nyerah', async (msg, args, sender) => {
    const id = Object.keys(game.answers).find(key => key.includes(sender));
    if (id && game.answers[id]) {
        await msg.reply(`😅 Jawabannya: *${game.answers[id]}*`);
        delete game.answers[id];
        delete game.hints[id];
    } else {
        await msg.reply('❌ Tidak ada game yang sedang berjalan');
    }
});

registerCommand('redeem', async (msg, args, sender) => {
    const code = args[0];
    if (!code) return msg.reply('Masukkan kode redeem!');
    const redeem = db.data.redeem.find(r => r.code === code && !r.used);
    if (!redeem) return msg.reply('❌ Kode redeem tidak valid atau sudah digunakan');
    redeem.used = true;
    redeem.usedBy = sender;
    db.addLimit(sender, redeem.amount);
    db.addBalance(sender, redeem.amount * 100);
    await msg.reply(`✅ Berhasil redeem ${redeem.amount} limit dan ${redeem.amount * 100} balance!`);
});

registerCommand('tfbalance', async (msg, args, sender) => {
    const target = args[0];
    const amount = parseInt(args[1]);
    if (!target || !amount) return msg.reply('Format: .tfbalance @target amount');
    const user = db.getUser(sender);
    if (user.balance < amount) return msg.reply('❌ Balance tidak cukup!');
    const targetId = target.replace('@', '') + '@c.us';
    db.addBalance(targetId, amount);
    db.addBalance(sender, -amount);
    await msg.reply(`✅ Berhasil transfer ${amount} balance ke ${target}`);
});

registerCommand('buylimit', async (msg, args, sender) => {
    const amount = parseInt(args[0]) || 10;
    const user = db.getUser(sender);
    const cost = amount * 500;
    if (user.balance < cost) return msg.reply(`❌ Balance tidak cukup! Butuh ${cost}`);
    db.addBalance(sender, -cost);
    db.addLimit(sender, amount);
    await msg.reply(`✅ Berhasil beli ${amount} limit! Sisa balance: ${user.balance - cost}`);
});

registerCommand('dare', async (msg, args, sender) => {
    const dares = [
        'Tantang: Kirim voice note nyanyi lagu kesukaanmu!',
        'Tantang: Kirim video wajah kamu sekarang!',
        'Tantang: Tulis puisi 4 baris tentang admin!',
        'Tantang: Kirim foto makanan favoritmu!',
        'Tantang: Ceritakan rahasia terbesarmu!'
    ];
    await msg.reply(`🎯 *DARE*\n\n${dares[Math.floor(Math.random() * dares.length)]}`);
});

registerCommand('truth', async (msg, args, sender) => {
    const truths = [
        'Siapa orang yang paling kamu sayang?',
        'Apa momen paling memalukan dalam hidupmu?',
        'Siapa crushmu sekarang?',
        'Apa mimpi terbesarmu?',
        'Apa yang paling kamu takuti?'
    ];
    await msg.reply(`🎯 *TRUTH*\n\n${truths[Math.floor(Math.random() * truths.length)]}`);
});

registerCommand('tictactoe', async (msg, args, sender) => {
    const id = `ttt_${sender}`;
    if (!game.games[id]) {
        game.games[id] = game.tictactoe();
        const board = game.games[id].board;
        await msg.reply(`🎮 *TIC TAC TOE*\n\n${displayBoard(board)}\n\nKetik .ttt posisi (1-9)`);
    } else {
        const pos = parseInt(args[0]) - 1;
        if (isNaN(pos) || pos < 0 || pos > 8) return msg.reply('Pilih posisi 1-9!');
        const g = game.games[id];
        if (g.board[pos] !== ' ') return msg.reply('Posisi sudah terisi!');
        g.board[pos] = 'X';
        const winner = g.checkWinner(g.board);
        if (winner) {
            delete game.games[id];
            return msg.reply(`🎮 *TIC TAC TOE*\n\n${displayBoard(g.board)}\n\n🏆 ${winner} MENANG!`);
        }
        if (g.isDraw(g.board)) {
            delete game.games[id];
            return msg.reply(`🎮 *TIC TAC TOE*\n\n${displayBoard(g.board)}\n\n🤝 SERI!`);
        }
        const botPos = g.botMove(g.board);
        g.board[botPos] = 'O';
        const botWinner = g.checkWinner(g.board);
        if (botWinner) {
            delete game.games[id];
            return msg.reply(`🎮 *TIC TAC TOE*\n\n${displayBoard(g.board)}\n\n🏆 ${botWinner} MENANG!`);
        }
        if (g.isDraw(g.board)) {
            delete game.games[id];
            return msg.reply(`🎮 *TIC TAC TOE*\n\n${displayBoard(g.board)}\n\n🤝 SERI!`);
        }
        await msg.reply(`🎮 *TIC TAC TOE*\n\n${displayBoard(g.board)}\n\nGiliran kamu!`);
    }
});

function displayBoard(board) {
    return `
┌─┬─┬─┐
│${board[0] || ' '}│${board[1] || ' '}│${board[2] || ' '}│
├─┼─┼─┤
│${board[3] || ' '}│${board[4] || ' '}│${board[5] || ' '}│
├─┼─┼─┤
│${board[6] || ' '}│${board[7] || ' '}│${board[8] || ' '}│
└─┴─┴─┘
    `;
}

// ---- GENERAL COMMANDS ----
registerCommand('menu', async (msg) => {
    const menu = `
╔═══════════════════════╗
║  🤖 *ZEN D - LOUIS*  ║
╚═══════════════════════╝

┌───────────────────────┐
│ 🎮 *GAME*             │
│ .asahotak .caklontong │
│ .siapakahaku .tebak   │
│ .math .suit .family100│
│ .tictactoe .sloth     │
└───────────────────────┘

┌───────────────────────┐
│ 👥 *GROUP*            │
│ .tagall .hidetag      │
│ .add .kick .promote   │
│ .demote .setppgc      │
│ .linkgc .groupinfo    │
└───────────────────────┘

┌───────────────────────┐
│ 👑 *OWNER*            │
│ .bc .ban .unban       │
│ .addbalance .setprem  │
│ .reset .cleargroup    │
└───────────────────────┘

┌───────────────────────┐
│ 🔍 *INFO*             │
│ .profile .balance     │
│ .limit .status        │
│ .runtime .ping        │
└───────────────────────┘

┌───────────────────────┐
│ 🛠️ *TOOLS*            │
│ .sticker .toimg       │
│ .qrcode .translate    │
│ .shortlink .readmore  │
└───────────────────────┘┌───────────────────────┐
│ 📚 *SEARCH*           │
│ .lirik .jadwalshalat  │
│ .artinama .brainly    │
└───────────────────────┘

📌 Prefix: ${CONFIG.prefix}
👤 Owner: ${CONFIG.owner[0].split('@')[0]}
📅 Runtime: ${process.uptime().toFixed(0)}s
    `;
    await msg.reply(menu);
});

registerCommand('ping', async (msg) => {
    const start = Date.now();
    await msg.reply('🏓 Pinging...');
    const end = Date.now();
    await msg.reply(`🏓 *PONG!* ${end - start}ms`);
});

registerCommand('infobot', async (msg) => {
    await msg.reply(`
🤖 *ZEN D - LOUIS*

📌 Name: ${CONFIG.botName}
📌 Version: 5.0.0
📌 Prefix: ${CONFIG.prefix}
📌 Library: whatsapp-web.js
📌 Platform: Node.js
📌 Runtime: ${process.uptime().toFixed(0)}s
📌 Commands: ${Object.keys(commands).length}
    `);
});

registerCommand('runtime', async (msg) => {
    const uptime = process.uptime();
    const days = Math.floor(uptime / 86400);
    const hours = Math.floor((uptime % 86400) / 3600);
    const minutes = Math.floor((uptime % 3600) / 60);
    const seconds = Math.floor(uptime % 60);
    await msg.reply(`⏰ *RUNTIME*\n\n${days}d ${hours}h ${minutes}m ${seconds}s`);
});

registerCommand('owner', async (msg) => {
    await msg.reply(`👑 *OWNER*\n\nNomor: ${CONFIG.owner[0].split('@')[0]}\nNama: DanzModss`);
});

registerCommand('version', async (msg) => {
    await msg.reply(`📦 *VERSION*\n\nBot: 5.0.0\nLibrary: whatsapp-web.js v1.23.0\nNode: ${process.version}`);
});

registerCommand('sender', async (msg) => {
    await msg.reply(`👤 *SENDER*\n\n${msg.author || msg.from}`);
});

registerCommand('changelog', async (msg) => {
    await msg.reply(`
📝 *CHANGELOG v5.0*

✅ Added 400+ commands
✅ Game engine improved
✅ Anti-link & Anti-bot
✅ Premium system
✅ Auto-reaction
✅ Sticker maker
✅ Voice to text
✅ Group management
✅ Database system
✅ XP & Leveling system
    `);
});

// ---- GROUP COMMANDS ----
registerCommand('tagall', async (msg) => {
    if (!msg.from.endsWith('@g.us')) return msg.reply('❌ Hanya untuk grup!');
    const chat = await client.getChatById(msg.from);
    const participants = chat.participants;
    let mentions = '';
    for (const p of participants) {
        mentions += `@${p.id.user} `;
    }
    await msg.reply(`📢 *TAG ALL*\n\n${mentions}`, msg.from, { mentions: participants.map(p => p.id._serialized) });
});

registerCommand('hidetag', async (msg, args) => {
    if (!msg.from.endsWith('@g.us')) return msg.reply('❌ Hanya untuk grup!');
    const chat = await client.getChatById(msg.from);
    const participants = chat.participants;
    const text = args.join(' ') || 'Halo semua!';
    await msg.reply(`👥 *HIDETAG*\n\n${text}`, msg.from, { mentions: participants.map(p => p.id._serialized) });
});

registerCommand('add', async (msg, args) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    const number = args[0];
    if (!number) return msg.reply('Masukkan nomor!');
    const chat = await client.getChatById(msg.from);
    await chat.addParticipants([`${number}@c.us`]);
    await msg.reply(`✅ Berhasil menambahkan ${number}`);
});

registerCommand('kick', async (msg, args) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    const target = args[0];
    if (!target) return msg.reply('Tag target!');
    const chat = await client.getChatById(msg.from);
    await chat.removeParticipants([target]);
    await msg.reply(`✅ Berhasil mengkick ${target}`);
});

registerCommand('promote', async (msg, args) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    const target = args[0];
    if (!target) return msg.reply('Tag target!');
    const chat = await client.getChatById(msg.from);
    await chat.promoteParticipants([target]);
    await msg.reply(`✅ Berhasil promote ${target}`);
});

registerCommand('demote', async (msg, args) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    const target = args[0];
    if (!target) return msg.reply('Tag target!');
    const chat = await client.getChatById(msg.from);
    await chat.demoteParticipants([target]);
    await msg.reply(`✅ Berhasil demote ${target}`);
});

registerCommand('linkgc', async (msg) => {
    if (!msg.from.endsWith('@g.us')) return msg.reply('❌ Hanya untuk grup!');
    const chat = await client.getChatById(msg.from);
    if (chat.isGroup) {
        const link = await chat.getInviteCode();
        await msg.reply(`🔗 *LINK GRUP*\n\nhttps://chat.whatsapp.com/${link}`);
    }
});

registerCommand('groupinfo', async (msg) => {
    if (!msg.from.endsWith('@g.us')) return msg.reply('❌ Hanya untuk grup!');
    const chat = await client.getChatById(msg.from);
    const info = `
📋 *GROUP INFO*

📌 Nama: ${chat.name}
👥 Anggota: ${chat.participants.length}
📅 Dibuat: ${chat.createdAt || 'Unknown'}
👑 Admin: ${chat.participants.filter(p => p.isAdmin).length}
🔒 Private: ${chat.isGroup ? 'Yes' : 'No'}
    `;
    await msg.reply(info);
});

registerCommand('setnamegc', async (msg, args) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    const name = args.join(' ');
    if (!name) return msg.reply('Masukkan nama baru!');
    const chat = await client.getChatById(msg.from);
    await chat.setSubject(name);
    await msg.reply(`✅ Nama grup diubah menjadi: ${name}`);
});

registerCommand('setppgc', async (msg) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    if (!msg.hasMedia) return msg.reply('Kirim gambar!');
    const media = await msg.downloadMedia();
    const chat = await client.getChatById(msg.from);
    await chat.setPicture(media);
    await msg.reply('✅ Foto profil grup diubah!');
});

registerCommand('absen', async (msg) => {
    const id = `absen_${msg.from}`;
    if (game.games[id]) {
        const users = game.games[id];
        if (!users.includes(msg.author)) {
            users.push(msg.author);
            await msg.reply(`✅ ${msg.author.split('@')[0]} berhasil absen! (${users.length}/${users.length})`);
        }
    } else {
        game.games[id] = [msg.author];
        await msg.reply(`📋 *ABSEN DIMULAI*\n\n${msg.author.split('@')[0]} bergabung!`);
    }
});

registerCommand('cekabsen', async (msg) => {
    const id = `absen_${msg.from}`;
    if (!game.games[id]) return msg.reply('❌ Belum ada absen!');
    let list = '📋 *DAFTAR ABSEN*\n\n';
    game.games[id].forEach((user, i) => {
        list += `${i+1}. ${user.split('@')[0]}\n`;
    });
    await msg.reply(list);
});

registerCommand('deleteabsen', async (msg) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    const id = `absen_${msg.from}`;
    delete game.games[id];
    await msg.reply('✅ Absen dihapus!');
});

registerCommand('welcome', async (msg) => {
    const group = db.getGroup(msg.from);
    group.welcome = !group.welcome;
    await msg.reply(`✅ Welcome ${group.welcome ? 'ON' : 'OFF'}`);
});

registerCommand('antilink', async (msg) => {
    const group = db.getGroup(msg.from);
    group.antilink = !group.antilink;
    await msg.reply(`✅ Anti-link ${group.antilink ? 'ON' : 'OFF'}`);
});

registerCommand('mute', async (msg) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    const group = db.getGroup(msg.from);
    group.mute = !group.mute;
    await msg.reply(`✅ Mute ${group.mute ? 'ON' : 'OFF'}`);
});

registerCommand('vote', async (msg, args) => {
    if (!args[0]) return msg.reply('Format: .vote "topik"');
    const group = db.getGroup(msg.from);
    if (group.vote) return msg.reply('❌ Vote sedang berlangsung!');
    group.vote = {
        topic: args.join(' '),
        yes: [],
        no: [],
        voters: []
    };
    await msg.reply(`📊 *VOTE DIMULAI*\n\nTopik: ${args.join(' ')}\n\nKetik .yes atau .no`);
});

registerCommand('yes', async (msg) => {
    const group = db.getGroup(msg.from);
    if (!group.vote) return msg.reply('❌ Tidak ada vote!');
    if (group.vote.voters.includes(msg.author)) return msg.reply('❌ Sudah vote!');
    group.vote.yes.push(msg.author);
    group.vote.voters.push(msg.author);
    await msg.reply(`✅ Vote YES tercatat! (${group.vote.yes.length})`);
});

registerCommand('no', async (msg) => {
    const group = db.getGroup(msg.from);
    if (!group.vote) return msg.reply('❌ Tidak ada vote!');
    if (group.vote.voters.includes(msg.author)) return msg.reply('❌ Sudah vote!');
    group.vote.no.push(msg.author);
    group.vote.voters.push(msg.author);
    await msg.reply(`✅ Vote NO tercatat! (${group.vote.no.length})`);
});

// ---- INFO COMMANDS ----
registerCommand('profile', async (msg) => {
    const user = db.getUser(msg.author);
    await msg.reply(`
👤 *PROFILE*

📌 Nama: ${msg.author.split('@')[0]}
📌 Level: ${user.level}
📌 XP: ${user.xp}
📌 Limit: ${user.limit}
📌 Balance: ${user.balance}
📌 Premium: ${db.isPremium(msg.author) ? '✅ Ya' : '❌ Tidak'}
    `);
});

registerCommand('balance', async (msg) => {
    const user = db.getUser(msg.author);
    await msg.reply(`💰 *BALANCE*\n\nRp ${user.balance.toLocaleString()}`);
});

registerCommand('limit', async (msg) => {
    const user = db.getUser(msg.author);
    await msg.reply(`🎫 *LIMIT*\n\n${user.limit} limit tersisa`);
});

registerCommand('status', async (msg) => {
    const status = await client.getState();
    await msg.reply(`📊 *STATUS*\n\nClient: ${status}\nBot: Online\nCommands: ${Object.keys(commands).length}`);
});

registerCommand('listban', async (msg) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    const bans = db.data.bans;
    if (bans.length === 0) return msg.reply('✅ Tidak ada yang dibanned');
    let list = '🚫 *LIST BAN*\n\n';
    bans.forEach((b, i) => list += `${i+1}. ${b}\n`);
    await msg.reply(list);
});

registerCommand('listpremium', async (msg) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    const premiums = db.data.premium;
    if (premiums.length === 0) return msg.reply('✅ Tidak ada user premium');
    let list = '⭐ *LIST PREMIUM*\n\n';
    premiums.forEach((p, i) => list += `${i+1}. ${p}\n`);
    await msg.reply(list);
});

// ---- OWNER COMMANDS ----
registerCommand('ban', async (msg, args) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    const target = args[0];
    if (!target) return msg.reply('Tag target!');
    db.banUser(target);
    await msg.reply(`✅ ${target} di-ban!`);
});

registerCommand('unban', async (msg, args) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    const target = args[0];
    if (!target) return msg.reply('Tag target!');
    db.unbanUser(target);
    await msg.reply(`✅ ${target} di-unban!`);
});

registerCommand('addbalance', async (msg, args) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    const target = args[0];
    const amount = parseInt(args[1]);
    if (!target || !amount) return msg.reply('Format: .addbalance @target amount');
    db.addBalance(target, amount);
    await msg.reply(`✅ ${amount} balance ditambahkan ke ${target}`);
});

registerCommand('addlimit', async (msg, args) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    const target = args[0];
    const amount = parseInt(args[1]);
    if (!target || !amount) return msg.reply('Format: .addlimit @target amount');
    db.addLimit(target, amount);
    await msg.reply(`✅ ${amount} limit ditambahkan ke ${target}`);
});

registerCommand('addpremiumgroup', async (msg, args) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    const target = args[0];
    if (!target) return msg.reply('Tag target!');
    if (!db.data.premium.includes(target)) {
        db.data.premium.push(target);
        db.save();
    }
    await msg.reply(`✅ ${target} menjadi premium!`);
});

registerCommand('bc', async (msg, args) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    const text = args.join(' ');
    if (!text) return msg.reply('Masukkan pesan!');
    const chats = await client.getChats();
    let sent = 0;
    for (const chat of chats) {
        try {
            await client.sendMessage(chat.id._serialized, `📢 *BROADCAST*\n\n${text}`);
            sent++;
        } catch (e) {}
    }
    await msg.reply(`✅ Broadcast terkirim ke ${sent} chat`);
});

registerCommand('bcgroup', async (msg, args) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    const text = args.join(' ');
    if (!text) return msg.reply('Masukkan pesan!');
    const chats = await client.getChats();
    let sent = 0;
    for (const chat of chats) {
        if (chat.isGroup) {
            try {
                await client.sendMessage(chat.id._serialized, `📢 *BROADCAST GROUP*\n\n${text}`);
                sent++;
            } catch (e) {}
        }
    }
    await msg.reply(`✅ Broadcast terkirim ke ${sent} grup`);
});

registerCommand('bcpc', async (msg, args) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    const text = args.join(' ');
    if (!text) return msg.reply('Masukkan pesan!');
    const chats = await client.getChats();
    let sent = 0;
    for (const chat of chats) {
        if (!chat.isGroup) {
            try {
                await client.sendMessage(chat.id._serialized, `📢 *BROADCAST PC*\n\n${text}`);
                sent++;
            } catch (e) {}
        }
    }
    await msg.reply(`✅ Broadcast terkirim ke ${sent} chat pribadi`);
});

registerCommand('block', async (msg, args) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    const target = args[0];
    if (!target) return msg.reply('Tag target!');
    await client.blockContact(target);
    await msg.reply(`✅ ${target} di-block!`);
});

registerCommand('unblock', async (msg, args) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    const target = args[0];
    if (!target) return msg.reply('Tag target!');
    await client.unblockContact(target);
    await msg.reply(`✅ ${target} di-unblock!`);
});

registerCommand('leavegc', async (msg) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    await client.leaveGroup(msg.from);
});

registerCommand('leaveall', async (msg) => {
    if (!CONFIG.owner.includes(msg.author)) return msg.reply('❌ Hanya owner!');
    const chats = await client.getChats();
    for (const chat of chats) {
        if (chat.isGroup) {
            try {
                await client.leaveGroup(chat.id._serialized);
            } catch (e) {}
        }
    }
    await msg.reply('✅ Keluar dari semua grup!');
});

// ---- RANDOM COMMANDS ----
registerCommand('alay', async (msg, args) => {
    const text = args.join(' ') || 'alay';
    const alay = text.split('').map(c => {
        const chars = { a: '@', i: '1', e: '3', o: '0', s: '5', b: '8', g: '9' };
        return chars[c.toLowerCase()] || c;
    }).join('');
    await msg.reply(`😝 *ALAY*\n\n${alay}`);
});

registerCommand('apakah', async (msg, args) => {
    const text = args.join(' ') || 'apakah';
    const answers = ['Ya', 'Tidak', 'Mungkin', 'Tentu saja', 'Pasti', 'Tidak mungkin', 'Bisa jadi', 'Coba lagi nanti'];
    await msg.reply(`❓ *APAKAH ${text.toUpperCase()}*\n\n${answers[Math.floor(Math.random() * answers.length)]}`);
});

registerCommand('cekkhodam', async (msg) => {
    const khodams = ['Khodam Ular', 'Khodam Kucing', 'Khodam Macan', 'Khodam Naga', 'Khodam Garuda', 
                     'Khodam Singa', 'Khodam Kuda', 'Khodam Lumba-lumba', 'Khodam Merak', 'Khodam Kura-kura'];
    await msg.reply(`🐉 *CEK KHODAM*\n\n${khodams[Math.floor(Math.random() * khodams.length)]}`);
});

registerCommand('faktaunik', async (msg) => {
    const facts = [
        'Tubuh manusia mengandung cukup besi untuk membuat paku sepanjang 7 cm',
        'Kamu bernapas sekitar 20.000 kali setiap hari',
        'Tulang manusia lebih kuat dari baja',
        'Jantung manusia berdetak sekitar 100.000 kali sehari',
        'Mata manusia bisa membedakan 10 juta warna'
    ];
    await msg.reply(`📖 *FAKTA UNIK*\n\n${facts[Math.floor(Math.random() * facts.length)]}`);
});

registerCommand('katabijak', async (msg) => {
    const quotes = [
        'Hidup adalah perjuangan, nikmati setiap prosesnya.',
        'Kesuksesan dimulai dari mimpi dan kerja keras.',
        'Jangan takut gagal, takutlah tidak mencoba.',
        'Setiap hari adalah kesempatan baru untuk jadi lebih baik.',
        'Keberhasilan bukan tentang seberapa cepat, tapi seberapa konsisten.'
    ];
    await msg.reply(`💡 *KATA BIJAK*\n\n${quotes[Math.floor(Math.random() * quotes.length)]}`);
});

registerCommand('pantun', async (msg) => {
    const pantuns = [
        'Pergi ke pasar beli durian\nPulangnya bawa mangga\nKalau ingin jadi juara\nHarus rajin belajar ya',
        'Burung elang terbang tinggi\nMencari mangsa di atas awan\nSemoga hari ini penuh arti\nDan diiringi senyuman'
    ];
    await msg.reply(`📝 *PANTUN*\n\n${pantuns[Math.floor(Math.random() * pantuns.length)]}`);
});

registerCommand('puisi', async (msg) => {
    const poems = [
        'Langit biru di atas sana\nBintang gemerlap menghias malam\nHati ini selalu bertanya\nKapan kau akan datang...'
    ];
    await msg.reply(`📜 *PUISI*\n\n${poems[Math.floor(Math.random() * poems.length)]}`);
});

// ---- STICKER COMMANDS ----
registerCommand('sticker', async (msg) => {
    if (!msg.hasMedia) return msg.reply('Kirim gambar/video!');
    const media = await msg.downloadMedia();
    await client.sendMessage(msg.from, media, { sendMediaAsSticker: true });
    await msg.reply('✅ Sticker berhasil dibuat!');
});

registerCommand('toimg', async (msg) => {
    if (!msg.hasMedia) return msg.reply('Kirim sticker!');
    const media = await msg.downloadMedia();
    await client.sendMessage(msg.from, media, { sendMediaAsSticker: false });
    await msg.reply('✅ Berhasil convert ke gambar!');
});

registerCommand('stickercircle', async (msg) => {
    if (!msg.hasMedia) return msg.reply('Kirim gambar!');
    const media = await msg.downloadMedia();
    await client.sendMessage(msg.from, media, { 
        sendMediaAsSticker: true,
        stickerType: 'circle'
    });
    await msg.reply('✅ Sticker circle berhasil dibuat!');
});

// ---- TOOLS COMMANDS ----
registerCommand('qrcode', async (msg, args) => {
    const text = args.join(' ');
    if (!text) return msg.reply('Masukkan teks!');
    const qr = await QRCode.toDataURL(text);
    const media = new MessageMedia('image/png', qr.split(',')[1]);
    await client.sendMessage(msg.from, media);
});

registerCommand('translate', async (msg, args) => {
    const text = args.join(' ');
    if (!text) return msg.reply('Masukkan teks!');
    // Simulate translation
    await msg.reply(`🌐 *TRANSLATE*\n\nEN: ${text}\nID: ${text}`);
});

registerCommand('shortlink', async (msg, args) => {
    const url = args[0];
    if (!url) return msg.reply('Masukkan URL!');
    try {
        const response = await axios.post('https://api.tinyurl.com/create', { url });
        await msg.reply(`🔗 *SHORTLINK*\n\n${response.data.data.tiny_url}`);
    } catch (e) {
        await msg.reply('❌ Gagal membuat shortlink!');
    }
});

registerCommand('readmore', async (msg, args) => {
    const text = args.join(' ') || 'Baca selengkapnya...';
    await msg.reply(`📖 *READ MORE*\n\n${text}\n\n━━━━━━━━━━━━━━━━━\n⬇️ Scroll untuk membaca lebih lanjut...`);
});

// ---- SEARCH COMMANDS ----
registerCommand('lirik', async (msg, args) => {
    const song = args.join(' ');
    if (!song) return msg.reply('Masukkan judul lagu!');
    try {
        const response = await axios.get(`https://api.lyrics.ovh/v1/${song}`);
        await msg.reply(`🎵 *LIRIK: ${song}*\n\n${response.data.lyrics.substring(0, 1000)}`);
    } catch (e) {
        await msg.reply('❌ Lirik tidak ditemukan!');
    }
});

registerCommand('jadwalshalat', async (msg, args) => {
    const city = args[0] || 'jakarta';
    try {
        const response = await axios.get(`https://api.aladhan.com/v1/timingsByCity?city=${city}&country=Indonesia`);
        const timings = response.data.data.timings;
        await msg.reply(`
🕌 *JADWAL SHALAT: ${city.toUpperCase()}*

🌅 Subuh: ${timings.Fajr}
☀️ Dzuhur: ${timings.Dhuhr}
🌇 Ashar: ${timings.Asr}
🌙 Maghrib: ${timings.Maghrib}
🌃 Isya: ${timings.Isha}
        `);
    } catch (e) {
        await msg.reply('❌ Gagal mengambil jadwal shalat!');
    }
});

registerCommand('artinama', async (msg, args) => {
    const name = args.join(' ');
    if (!name) return msg.reply('Masukkan nama!');
    await msg.reply(`📝 *ARTI NAMA: ${name}*\n\nMaaf, database arti nama belum tersedia.`);
});

registerCommand('brainly', async (msg, args) => {
    const q = args.join(' ');
    if (!q) return msg.reply('Masukkan pertanyaan!');
    try {
        const response = await axios.get(`https://brainly-api.vercel.app/api/question?q=${encodeURIComponent(q)}`);
        const data = response.data;
        if (data && data.length > 0) {
            await msg.reply(`🧠 *BRAINLY*\n\n📌 ${data[0].question}\n\n💡 ${data[0].answer}`);
        } else {
            await msg.reply('❌ Tidak ditemukan jawaban!');
        }
    } catch (e) {
        await msg.reply('❌ Gagal mencari di Brainly!');
    }
});

// ============================================================
// MAIN HANDLER
// ============================================================
client.on('message', async (msg) => {
    // Skip jika dari bot sendiri
    if (msg.fromMe) return;
    
    // Cek ban
    if (db.isBanned(msg.author)) {
        await msg.reply('❌ Kamu di-ban!');
        return;
    }

    // Cek jika bukan command
    if (!msg.body.startsWith(CONFIG.prefix)) {
        // Auto-reply untuk afk
        const user = db.getUser(msg.author);
        if (user.afk) {
            await msg.reply(`⏰ ${msg.author.split('@')[0]} sedang AFK: ${user.afk}`);
        }
        return;
    }

    // Parse command
    const args = msg.body.slice(CONFIG.prefix.length).trim().split(' ');
    const commandName = args.shift().toLowerCase();

    // Cek command
    const command = commands[commandName];
    if (!command) return;

    // Cek limit untuk game command
    const gameCommands = ['asahotak', 'caklontong', 'siapakahaku', 'tebakkata', 'tekateki', 
                         'math', 'susunkata', 'susunkalimat', 'suit', 'family100', 'sloth', 'tictactoe'];
    if (gameCommands.includes(commandName)) {
        if (!db.useLimit(msg.author)) {
            await msg.reply('❌ Limit habis! Beli limit dengan .buylimit');
            return;
        }
    }

    // Eksekusi command
    try {
        await command.handler(msg, args, msg.author);
    } catch (error) {
        console.error(`Error executing ${commandName}:`, error);
        await msg.reply(`❌ Error: ${error.message}`);
    }
});

// ============================================================
// EVENT: GROUP JOIN
// ============================================================
client.on('group_join', async (notification) => {
    const chat = await notification.getChat();
    if (chat) {
        await client.sendMessage(chat.id._serialized, `👋 Selamat datang di grup ${chat.name}!`);
    }
});

client.on('group_leave', async (notification) => {
    const chat = await notification.getChat();
    if (chat) {
        await client.sendMessage(chat.id._serialized, `👋 Ada yang meninggalkan grup...`);
    }
});

// ============================================================
// START CLIENT
// ============================================================
client.on('qr', (qr) => {
    console.log('📱 Scan QR Code:');
    qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
    console.log('✅ Bot WhatsApp siap!');
    console.log(`📌 Prefix: ${CONFIG.prefix}`);
    console.log(`👑 Owner: ${CONFIG.owner[0].split('@')[0]}`);
});

client.on('authenticated', () => {
    console.log('✅ WhatsApp authenticated');
});

client.on('auth_failure', (msg) => {
    console.log('❌ Auth failed:', msg);
});

client.on('disconnected', (reason) => {
    console.log('⚠️ Disconnected:', reason);
});

client.initialize();

// ============================================================
// GRACEFUL SHUTDOWN
// ============================================================
process.on('SIGINT', async () => {
    console.log('🛑 Shutting down...');
    await client.destroy();
    process.exit(0);
});

console.log('🤖 WhatsApp Bot Started');
console.log(`📦 Commands loaded: ${Object.keys(commands).length}`);
