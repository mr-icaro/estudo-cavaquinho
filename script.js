// ============================================================
// 1. TABELA CROMÁTICA CORRETA (NOMES COMPLETOS + ENARMONIA)
// ============================================================
const cromatica = [
    // Naturais
    { cifra: 'C',  nome: 'Dó',             enarmonia: null,   tipo: 'natural' },
    { cifra: 'D',  nome: 'Ré',             enarmonia: null,   tipo: 'natural' },
    { cifra: 'E',  nome: 'Mi',             enarmonia: null,   tipo: 'natural' },
    { cifra: 'F',  nome: 'Fá',             enarmonia: null,   tipo: 'natural' },
    { cifra: 'G',  nome: 'Sol',            enarmonia: null,   tipo: 'natural' },
    { cifra: 'A',  nome: 'Lá',             enarmonia: null,   tipo: 'natural' },
    { cifra: 'B',  nome: 'Si',             enarmonia: null,   tipo: 'natural' },
    // Acidentes (sustenidos e bemóis com nomes completos)
    { cifra: 'C#', nome: 'Dó sustenido',   enarmonia: 'Db',   tipo: 'acidente' },
    { cifra: 'Db', nome: 'Ré bemol',       enarmonia: 'C#',   tipo: 'acidente' },
    { cifra: 'D#', nome: 'Ré sustenido',   enarmonia: 'Eb',   tipo: 'acidente' },
    { cifra: 'Eb', nome: 'Mi bemol',       enarmonia: 'D#',   tipo: 'acidente' },
    { cifra: 'F#', nome: 'Fá sustenido',   enarmonia: 'Gb',   tipo: 'acidente' },
    { cifra: 'Gb', nome: 'Sol bemol',      enarmonia: 'F#',   tipo: 'acidente' },
    { cifra: 'G#', nome: 'Sol sustenido',  enarmonia: 'Ab',   tipo: 'acidente' },
    { cifra: 'Ab', nome: 'Lá bemol',       enarmonia: 'G#',   tipo: 'acidente' },
    { cifra: 'A#', nome: 'Lá sustenido',   enarmonia: 'Bb',   tipo: 'acidente' },
    { cifra: 'Bb', nome: 'Si bemol',       enarmonia: 'A#',   tipo: 'acidente' }
];

// As 12 alturas primárias (uma representação por altura) para o braço
const cifras12 = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];

// Afinação do cavaquinho (1ª corda = Ré aguda, 4ª = Ré grave)
const afinacao = ['D', 'B', 'G', 'D'];

// ============================================================
// 2. CONFIGURAÇÃO DO GOOGLE APPS SCRIPT
// ============================================================
// ⚠️ SUBSTITUA PELA URL GERADA APÓS O DEPLOY
const GAS_URL = 'https://script.google.com/macros/s/AKfycbwRrGgYwQth2NNJeWoMjLqroEWq4LS6k1b8zTxcIl9nZNkiQRzFfpgmcSOn6W2BRDb-Hg/exec';

// ============================================================
// 3. ESTADO DO JOGO
// ============================================================
let aluno = { nome: '', nivel: 'iniciante', respostas: [], inicio: null };
let perguntaAtual = null;
let acertos = 0;
let erros = 0;
let totalPerguntas = 10;
let perguntasRespondidas = 0;

// ============================================================
// 4. GERAÇÃO DE PERGUNTAS
// ============================================================
function gerarMapaBraco() {
    const mapa = [];
    afinacao.forEach((notaCorda, idxCorda) => {
        const posBase = cifras12.indexOf(notaCorda);
        for (let casa = 0; casa <= 12; casa++) {
            const cifraResultante = cifras12[(posBase + casa) % 12];
            const entrada = cromatica.find(n => n.cifra === cifraResultante);
            mapa.push({ corda: idxCorda + 1, casa, cifra: entrada.cifra, nome: entrada.nome });
        }
    });
    return mapa;
}

function sortearPergunta() {
    // Progressão pedagógica: primeiras 5 perguntas só com naturais
    const faseNaturais = perguntasRespondidas < 5;
    const tipos = faseNaturais
        ? ['cifra_para_nome', 'nome_para_cifra', 'braco_posicao']
        : ['cifra_para_nome', 'nome_para_cifra', 'braco_posicao', 'enarmonia'];
    const tipo = tipos[Math.floor(Math.random() * tipos.length)];

    if (tipo === 'cifra_para_nome') {
        const pool = faseNaturais
            ? cromatica.filter(n => n.tipo === 'natural')
            : cromatica;
        const entrada = pool[Math.floor(Math.random() * pool.length)];
        const opcoes = gerarOpcoesNomes(entrada.nome, faseNaturais);
        return {
            tipo,
            pergunta: `A cifra "${entrada.cifra}" corresponde a qual nota?`,
            opcoes,
            correta: entrada.nome
        };
    }

    if (tipo === 'nome_para_cifra') {
        const pool = faseNaturais
            ? cromatica.filter(n => n.tipo === 'natural')
            : cromatica;
        const entrada = pool[Math.floor(Math.random() * pool.length)];
        const opcoes = gerarOpcoesCifras(entrada.cifra, faseNaturais);
        return {
            tipo,
            pergunta: `A nota "${entrada.nome}" tem qual cifra?`,
            opcoes,
            correta: entrada.cifra
        };
    }

    if (tipo === 'braco_posicao') {
        const mapa = gerarMapaBraco();
        const pos = mapa[Math.floor(Math.random() * mapa.length)];
        const opcoes = gerarOpcoesCifras(pos.cifra, faseNaturais);
        return {
            tipo,
            pergunta: `Na ${pos.corda}ª corda, casa ${pos.casa}, qual nota encontramos?`,
            opcoes,
            correta: pos.cifra
        };
    }

    // enarmonia (só entra após a 5ª pergunta)
    const comEnarmonia = cromatica.filter(n => n.enarmonia !== null);
    const entrada = comEnarmonia[Math.floor(Math.random() * comEnarmonia.length)];
    const opcoes = [entrada.enarmonia];
    const pool = ['C','C#','Db','D','D#','Eb','E','F','F#','Gb','G','G#','Ab','A','A#','Bb','B'];
    while (opcoes.length < 4) {
        const candidato = pool[Math.floor(Math.random() * pool.length)];
        if (!opcoes.includes(candidato)) opcoes.push(candidato);
    }
    opcoes.sort(() => Math.random() - 0.5);
    return {
        tipo,
        pergunta: `Qual nota representa a mesma altura sonora que "${entrada.cifra}" (${entrada.nome})?`,
        opcoes,
        correta: entrada.enarmonia
    };
}

function gerarOpcoesNomes(correta, apenasNaturais = false) {
    const todosNomes = apenasNaturais
        ? ['Dó', 'Ré', 'Mi', 'Fá', 'Sol', 'Lá', 'Si']
        : [
            'Dó', 'Ré', 'Mi', 'Fá', 'Sol', 'Lá', 'Si',
            'Dó sustenido', 'Ré sustenido', 'Fá sustenido',
            'Sol sustenido', 'Lá sustenido',
            'Ré bemol', 'Mi bemol', 'Sol bemol',
            'Lá bemol', 'Si bemol'
        ];
    const opcoes = [correta];
    while (opcoes.length < 4) {
        const candidato = todosNomes[Math.floor(Math.random() * todosNomes.length)];
        if (!opcoes.includes(candidato)) opcoes.push(candidato);
    }
    return opcoes.sort(() => Math.random() - 0.5);
}

function gerarOpcoesCifras(correta, apenasNaturais = false) {
    const todasCifras = apenasNaturais
        ? ['C', 'D', 'E', 'F', 'G', 'A', 'B']
        : ['C','C#','Db','D','D#','Eb','E','F','F#','Gb','G','G#','Ab','A','A#','Bb','B'];
    const opcoes = [correta];
    while (opcoes.length < 4) {
        const candidato = todasCifras[Math.floor(Math.random() * todasCifras.length)];
        if (!opcoes.includes(candidato)) opcoes.push(candidato);
    }
    return opcoes.sort(() => Math.random() - 0.5);
}

// ============================================================
// 5. LÓGICA DO QUIZ
// ============================================================
function carregarPergunta() {
    if (perguntasRespondidas >= totalPerguntas) return finalizarSessao();
    perguntaAtual = sortearPergunta();
    document.getElementById('pergunta-texto').textContent = perguntaAtual.pergunta;
    const container = document.getElementById('opcoes-container');
    container.innerHTML = '';
    const feedback = document.getElementById('feedback');
    feedback.textContent = '';
    feedback.className = 'feedback';
    document.getElementById('btn-proxima').style.display = 'none';

    perguntaAtual.opcoes.forEach(opcao => {
        const btn = document.createElement('button');
        btn.className = 'opcao-btn';
        btn.textContent = opcao;
        btn.onclick = () => responder(opcao, btn);
        container.appendChild(btn);
    });
}

function responder(opcao, btn) {
    const botoes = document.querySelectorAll('.opcao-btn');
    botoes.forEach(b => { b.disabled = true; });
    const acertou = opcao === perguntaAtual.correta;
    const feedback = document.getElementById('feedback');

    if (acertou) {
        btn.classList.add('correta');
        feedback.textContent = '✅ Correto!';
        feedback.className = 'feedback sucesso';
        acertos++;
    } else {
        btn.classList.add('errada');
        botoes.forEach(b => {
            if (b.textContent === perguntaAtual.correta) b.classList.add('correta');
        });
        feedback.textContent = `❌ Errado. A resposta correta é: ${perguntaAtual.correta}`;
        feedback.className = 'feedback erro';
        erros++;
    }

    aluno.respostas.push({
        tipo: perguntaAtual.tipo,
        pergunta: perguntaAtual.pergunta,
        correta: perguntaAtual.correta,
        dada: opcao,
        acertou,
        timestamp: new Date().toISOString()
    });

    perguntasRespondidas++;
    document.getElementById('placar').textContent = `Acertos: ${acertos} | Erros: ${erros}`;
    document.getElementById('btn-proxima').style.display = 'block';
}

function finalizarSessao() {
    enviarParaGoogleSheets(aluno);
    const codigo = gerarRelatorio(aluno);
    document.getElementById('resumo-resultado').innerHTML =
        `Você acertou <strong>${acertos}</strong> de <strong>${totalPerguntas}</strong> perguntas.<br><br>` +
        `Código do relatório (copie e envie ao professor):<br>` +
        `<textarea readonly style="width:100%; height:80px; margin-top:8px; font-size:12px;">${codigo}</textarea>`;
    document.getElementById('tela-quiz').classList.remove('ativa');
    document.getElementById('tela-resultado').classList.add('ativa');
}

function gerarRelatorio(dados) {
    const json = JSON.stringify(dados);
    return btoa(unescape(encodeURIComponent(json)));
}

// ============================================================
// 6. ENVIO PARA O GOOGLE SHEETS
// ============================================================
async function enviarParaGoogleSheets(dados) {
    if (!GAS_URL || GAS_URL === 'COLE COLE_AQUI_SUA_URL_DO_APPS_SCRIPT') {
        console.warn('URL do Google Apps Script não configurada. Dados não enviados.');
        return;
    }
    try {
        for (const resp of dados.respostas) {
            await fetch(GAS_URL, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    aluno: dados.nome,
                    nivel: dados.nivel,
                    ...resp
                })
            });
        }
        console.log('Dados enviados para o Google Sheets.');
    } catch (e) {
        console.error('Erro ao enviar para o Google Sheets:', e);
    }
}

// ============================================================
// 7. INICIALIZAÇÃO E EVENTOS
// ============================================================
document.getElementById('btn-comecar').addEventListener('click', () => {
    const nome = document.getElementById('nome-aluno').value.trim();
    if (!nome) { alert('Por favor, digite seu nome.'); return; }
    aluno = { nome, nivel: 'iniciante', respostas: [], inicio: new Date().toISOString() };
    acertos = 0; erros = 0; perguntasRespondidas = 0;
    document.getElementById('info-aluno').textContent = `Aluno: ${nome}`;
    document.getElementById('placar').textContent = `Acertos: 0 | Erros: 0`;
    document.getElementById('tela-inicio').classList.remove('ativa');
    document.getElementById('tela-quiz').classList.add('ativa');
    carregarPergunta();
});

document.getElementById('btn-proxima').addEventListener('click', carregarPergunta);

document.getElementById('btn-reiniciar').addEventListener('click', () => {
    document.getElementById('tela-resultado').classList.remove('ativa');
    document.getElementById('tela-inicio').classList.add('ativa');
});

// Painel do Professor (acessível via URL: .../#professor)
if (window.location.hash === '#professor') {
    document.getElementById('tela-inicio').classList.remove('ativa');
    document.getElementById('tela-professor').classList.add('ativa');
}

document.getElementById('btn-analisar').addEventListener('click', () => {
    const codigo = document.getElementById('input-relatorio').value.trim();
    if (!codigo) return;
    try {
        const dados = JSON.parse(decodeURIComponent(escape(atob(codigo))));
        const acertos = dados.respostas.filter(r => r.acertou).length;
        const total = dados.respostas.length;
        let html = `<h3>Relatório de ${dados.nome}</h3>`;
        html += `<p>Acertos: ${acertos} / ${total} (${Math.round(acertos/total*100)}%)</p>`;
        html += `<p>Data: ${new Date(dados.inicio).toLocaleString()}</p>`;
        html += '<h4>Detalhes:</h4><ul>';
        dados.respostas.forEach(r => {
            html += `<li>${r.acertou ? '✅' : '❌'} ${r.pergunta} → Sua resposta: ${r.dada} (Correta: ${r.correta})</li>`;
        });
        html += '</ul>';
        document.getElementById('resultado-professor').innerHTML = html;
    } catch (e) {
        document.getElementById('resultado-professor').innerHTML = '<p style="color:red;">Código inválido.</p>';
    }
});