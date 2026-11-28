// Copia o app web (../lme-app) para www/, que o Capacitor empacota no app iOS.
const fs = require('fs'), path = require('path');
const ORIGEM = path.resolve(__dirname, '..', 'web');
const DESTINO = path.resolve(__dirname, '..', 'www');
const ITENS = ['index.html', 'css', 'js', 'dados'];
fs.rmSync(DESTINO, { recursive: true, force: true });
fs.mkdirSync(DESTINO, { recursive: true });
for (const it of ITENS.filter(i => fs.existsSync(path.join(ORIGEM, i)))) fs.cpSync(path.join(ORIGEM, it), path.join(DESTINO, it), { recursive: true });
console.log('www/ atualizado a partir de', ORIGEM);
