// --- 1. CONFIGURAÇÃO INICIAL DO CANVAS ---
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Guardamos o tamanho lógico original do jogo
const LARGURA_ALVO = 800;
const ALTURA_ALVO = 480;

function ajustarTela() {
    const larguraJanela = window.innerWidth * 0.95; // 95% da tela para deixar uma margem
    const alturaJanela = window.innerHeight * 0.7;  // 70% da altura para sobrar espaço pros botões

    // Calcula as proporções
    const proporcaoLargura = larguraJanela / LARGURA_ALVO;
    const proporcaoAltura = alturaJanela / ALTURA_ALVO;
    const proporcao = Math.min(proporcaoLargura, proporcaoAltura);

    // Ajusta o tamanho visual do Canvas via CSS sem distorcer os pixels internos
    canvas.style.width = (LARGURA_ALVO * proporcao) + "px";
    canvas.style.height = (ALTURA_ALVO * proporcao) + "px";
}

// Executa ao carregar a página e sempre que mudar o tamanho da janela
window.addEventListener('resize', ajustarTela);
window.addEventListener('DOMContentLoaded', ajustarTela);

// --- 2. CONFIGURAÇÕES DAS PALETAS ---
const barraWidth = 15;
const barraHeight = 80;

let jogadorPosX = 20; 
let jogadorPosY = (canvas.height - barraHeight) / 2; 

let oponentePosX = canvas.width - 20 - barraWidth; 
let oponentePosY = (canvas.height - barraHeight) / 2; 

// --- 3. CONFIGURAÇÕES DA BOLA ---
let bolaPosX = canvas.width / 2;
let bolaPosY = canvas.height / 2;
let bolaAngulo = 2; 
let bolaParaDireita = true;

// --- 4. VELOCIDADES E PLACAR ---
const velocidadeJogador = 8;     // CORRIGIDO: Todas com "e" agora
let velocidadeOponente = 5; 
let velocidadeBola = 7;
let nivelAtual = "medio";

let pontosJogador = 0;
let pontosOponente = 0;

// --- 5. CONTROLE DE INPUTS (TECLADO) ---
let jogadorParaCima = false;
let jogadorParaBaixo = false;

function keyDown(e) {
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        jogadorParaCima = true;
    }
    if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        jogadorParaBaixo = true;
    }
}

function keyUp(e) {
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        jogadorParaCima = false;
    }
    if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        jogadorParaBaixo = false;
    }
}

document.addEventListener('keydown', keyDown, false);
document.addEventListener('keyup', keyUp, false);
// --- CONTROLE PARA TELAS TOUCH ---

function aplicarNivel() {
    if (nivelAtual === "facil") {
        velocidadeOponente = 4;
        velocidadeBola = 5;
    } else if (nivelAtual === "medio") {
        velocidadeOponente = 5;
        velocidadeBola = 7;
    } else if (nivelAtual === "dificil") {
        velocidadeOponente = 6;
        velocidadeBola = 9;
    }
}

function atualizarNivel(novoNivel) {
    nivelAtual = novoNivel;
    aplicarNivel();
}

aplicarNivel();

function gerenciarTouch(e) {
    // Evita que a tela fique subindo/descendo ou dando zoom ao arrastar o dedo no jogo
    e.preventDefault();

    // Pega a posição do primeiro toque na tela
    const toque = e.touches[0];
    
    // Descobre onde o Canvas está posicionado na tela do celular
    const rect = canvas.getBoundingClientRect();
    
    // Calcula a posição Y do toque relativa ao Canvas atual mapeada para o tamanho lógico (480)
    const toqueY_Canvas_Real = toque.clientY - rect.top;
    const escalaY = canvas.height / rect.height;
    const toqueY_Logico = toqueY_Canvas_Real * escalaY;

    // Move o centro da paleta do jogador para a posição do dedo
    jogadorPosY = toqueY_Logico - (barraHeight / 2);

    // Garante que a paleta não saia das bordas do jogo
    if (jogadorPosY < 0) {
        jogadorPosY = 0;
    }
    if (jogadorPosY > canvas.height - barraHeight) {
        jogadorPosY = canvas.height - barraHeight;
    }
}

// Registra os eventos de touch no Canvas
canvas.addEventListener('touchstart', gerenciarTouch, { passive: false });
canvas.addEventListener('touchmove', gerenciarTouch, { passive: false });

// --- 6. LOOP DO JOGO (Roda a cada 30ms) ---
// --- CONTROLE DE ESTADO DO JOGO ---
let loopDoJogo = null; // Guarda o ID do setInterval
let jogoRodando = false; // Evita criar múltiplos loops se clicar em iniciar várias vezes

function iniciarJogo() {
    if (!jogoRodando) {
        jogoRodando = true;
        tocarSomRetro(440, 0.1);
        loopDoJogo = setInterval(gameLoop, 30);
    }
}

function pausarJogo() {
    if (jogoRodando) {
        jogoRodando = false;
        clearInterval(loopDoJogo); // Para o setInterval, congelando o jogo
    }
}

function finalizarJogo() {
    // 1. Para o jogo completamente
    jogoRodando = false;
    clearInterval(loopDoJogo);
    
    // 2. Reseta o placar
    pontosJogador = 0;
    pontosOponente = 0;
    
    // 3. Coloca a bola e os jogadores nas posições iniciais
    jogadorPosY = (canvas.height - barraHeight) / 2;
    oponentePosY = (canvas.height - barraHeight) / 2;
    resetBola();
    
    // 4. Redesenha a tela limpa com tudo resetado
    desenharElementos();
}

function gameLoop() {
    // A. Movimentação do Jogador
    if (jogadorParaCima && jogadorPosY > 0) {
        jogadorPosY -= velocidadeJogador;
    }
    if (jogadorParaBaixo && jogadorPosY < (canvas.height - barraHeight)) {
        jogadorPosY += velocidadeJogador;
    }

    // B. Movimentação do Oponente (IA)
    let centroOponente = oponentePosY + (barraHeight / 2);
    if (bolaPosY > centroOponente && oponentePosY < (canvas.height - barraHeight)) {
        oponentePosY += velocidadeOponente;
    } else if (bolaPosY < centroOponente && oponentePosY > 0) {
        oponentePosY -= velocidadeOponente;
    }

    // C. Colisão da Bola com o Jogador (Esquerda)
    if ((bolaPosX - 10) < (jogadorPosX + barraWidth) && 
        (bolaPosY + 10) > jogadorPosY && 
        (bolaPosY - 10) < (jogadorPosY + barraHeight)) {
        
        bolaParaDireita = true;
        tocarSomRetro(640, 0.08);
        
        if (jogadorParaCima) {
            bolaAngulo = Math.floor(Math.random() * 10) - 9;
        } else if (jogadorParaBaixo) {
            bolaAngulo = Math.floor(Math.random() * 10);
        }
    }
    
    // D. Colisão da Bola com o Oponente (Direita)
    else if ((bolaPosX + 10) > oponentePosX && 
             (bolaPosY + 10) > oponentePosY && 
             (bolaPosY - 10) < (oponentePosY + barraHeight)) {
        
        bolaParaDireita = false;
        tocarSomRetro(640, 0.08);
        
        let oponenteSubindo = (bolaPosY < centroOponente); 
        if (oponenteSubindo) {
            bolaAngulo = Math.floor(Math.random() * 10) - 9;
        } else {
            bolaAngulo = Math.floor(Math.random() * 10);
        }
    }

    // E. Colisão com Teto e Chão
    if ((bolaPosY + 10) > canvas.height || (bolaPosY - 10) < 0) {
        bolaAngulo = bolaAngulo * -1;
        tocarSomRetro(320, 0.06);
    }

    // F. ATUALIZAÇÃO DA POSIÇÃO DA BOLA
    bolaPosY += bolaAngulo;
    if (bolaParaDireita) {
        bolaPosX += velocidadeBola;
    } else {
        bolaPosX -= velocidadeBola;
    }

    // G. Sistema de Pontuação e Reset
    if (bolaPosX < 0) {
        pontosOponente++;
        tocarSomRetro(180, 0.15);
        resetBola();
    } else if (bolaPosX > canvas.width) {
        pontosJogador++;
        tocarSomRetro(180, 0.15);
        resetBola();
    }

    // H. Renderiza tudo na tela
    desenharElementos();
}

// --- 7. FUNÇÃO DE DESENHO ---
function desenharElementos() {
    // Limpa a tela (Fundo Preto)
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Linha pontilhada do meio
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.stroke();
    ctx.setLineDash([]); // Reseta o pontilhado

    // Desenha as Paletas
    ctx.fillStyle = "#fff";
    ctx.fillRect(jogadorPosX, jogadorPosY, barraWidth, barraHeight);
    ctx.fillRect(oponentePosX, oponentePosY, barraWidth, barraHeight);

    // Desenha a Bola
    ctx.fillRect(bolaPosX - 10, bolaPosY - 10, 20, 20);

    // Desenha o Placar
    ctx.font = "45px monospace";
    ctx.fillText(pontosJogador, canvas.width / 4, 60);
    ctx.fillText(pontosOponente, (canvas.width / 4) * 3, 60);
}

// --- 8. RESET DA BOLA ---
function resetBola() {
    bolaPosX = canvas.width / 2;
    bolaPosY = canvas.height / 2;
    bolaAngulo = Math.floor(Math.random() * 6) - 3; 
    if (bolaAngulo === 0) bolaAngulo = 2; 
    bolaParaDireita = !bolaParaDireita;
}

// --- SINTETIZADOR DE SONS RETRÔ (WEB AUDIO API) ---
function tocarSomRetro(frequencia, duracao) {
    // Cria o contexto de áudio do navegador
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return; // Se o navegador não der suporte, ignora
    
    const ctxAudio = new AudioContext();
    
    // Cria um oscilador (gerador de onda) e um controlador de volume (ganho)
    const oscilador = ctxAudio.createOscillator();
    const ganho = ctxAudio.createGain();
    
    // Conecta os nós: Oscilador -> Volume -> Alto-falantes
    oscilador.connect(ganho);
    ganho.connect(ctxAudio.destination);
    
    // O Atari usava ondas quadradas (square) para aquele som "rasgado" de 8-bits
    oscilador.type = "square";
    oscilador.frequency.setValueAtTime(frequencia, ctxAudio.currentTime);
    
    // Configura o volume e faz um "fade-out" rápido para não dar estalo no som
    ganho.gain.setValueAtTime(0.1, ctxAudio.currentTime); // Volume em 10% para não estourar o ouvido
    ganho.gain.exponentialRampToValueAtTime(0.001, ctxAudio.currentTime + duracao);
    
    // Liga o som e desliga após o tempo de duração
    oscilador.start(ctxAudio.currentTime);
    oscilador.stop(ctxAudio.currentTime + duracao);
}