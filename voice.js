// ============================================
// SISTEMA DE VOZ - Assistente Virtual JARVIS
// ============================================

class VoiceSystem {
    constructor(assistant) {
        this.assistant = assistant;
        this.isListening = false;
        this.isSpeaking = false;
        this.wakeWordActive = false;
        
        // Configurações
        this.wakeWords = ['jarvis', 'assistente', 'computador', 'ei assistente'];
        this.stopWords = ['obrigado', 'tchau', 'até logo', 'ate logo', 'desligar', 'silêncio', 'pare'];
        
        // Referências DOM
        this.voiceButton = null;
        this.voiceStatus = null;
        this.audioVisualizer = null;
        this.waveCanvas = null;
        this.waveContext = null;
        
        // Speech Recognition
        this.recognition = null;
        this.setupSpeechRecognition();
        
        // Speech Synthesis
        this.synthesis = window.speechSynthesis;
        this.voice = null;
        this.setupSpeechSynthesis();
        
        // Audio Context para visualizador
        this.audioContext = null;
        this.analyser = null;
        this.dataArray = null;
        
        this.init();
    }
    
    async init() {
        this.createVoiceUI();
        
        // Verificar permissão do microfone primeiro
        await this.checkMicrophonePermission();
    }
    
    async checkMicrophonePermission() {
        try {
            console.log('🔍 Verificando permissão do microfone...');
            
            // Tentar acessar o microfone via getUserMedia primeiro
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach(track => track.stop());
            
            console.log('✅ Microfone acessível! Iniciando sistema de voz...');
            
            // Iniciar indicador de nível de áudio para diagnóstico visual
            this.startAudioLevelCheck();
            
            this.startWakeWordListener();
            
        } catch (err) {
            console.error('❌ Erro ao acessar microfone:', err);
            
            let message = '';
            switch(err.name) {
                case 'NotAllowedError':
                    message = 'Permissão negada. Clique no 🔒 ao lado da URL e permita o microfone.';
                    break;
                case 'NotFoundError':
                    message = 'Nenhum microfone encontrado. Verifique se seu microfone está conectado.';
                    break;
                case 'NotReadableError':
                    message = 'Microfone em uso por outro aplicativo. Feche outros apps.';
                    break;
                default:
                    message = `Erro: ${err.message}`;
            }
            
            this.updateVoiceStatus('error');
            
            // Mostrar alerta ao usuário
            if (this.voiceStatus) {
                this.voiceStatus.innerHTML = `<span style="color: #ff6b6b;">${message}</span>`;
            }
            
            alert(`🎤 Problema com o microfone:\n\n${message}\n\nDicas para Notebook Acer:\n1. Pressione Fn + F4 (ou tecla com ícone de microfone)\n2. Verifique se o microfone não está mutado no Windows\n3. Configurações → Privacidade → Microfone → Ative`);
        }
    }
    
    // ==================== SPEECH RECOGNITION ====================
    
    setupSpeechRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (!SpeechRecognition) {
            console.warn('Speech Recognition não suportado neste navegador');
            return;
        }
        
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        
        // Testar diferentes códigos de idioma
        const langCodes = ['pt-BR', 'pt_BR', 'pt', 'en-US'];
        this.recognition.lang = 'pt-BR';
        
        console.log('🌐 Idioma configurado:', this.recognition.lang);
        console.log('🌐 Alternativas testadas:', langCodes);
        
        this.recognition.maxAlternatives = 1;
        
        this.recognition.onstart = () => {
            this.isListening = true;
            this.updateVoiceStatus('listening');
            console.log('🎙️ Reconhecimento iniciado! Fale agora...');
        };
        
        this.recognition.onend = () => {
            this.isListening = false;
            this.updateVoiceStatus('idle');
            console.log('⏹️ Reconhecimento parado.');
            
            // Reiniciar apenas se estiver aguardando wake word (não no modo ativo)
            if (!this.wakeWordActive) {
                console.log('🔄 Reiniciando modo espera...');
                setTimeout(() => this.startWakeWordListener(), 500);
            } else {
                console.log('⏸️ Modo ativo - não reiniciando automático');
            }
        };
        
        this.recognition.onaudiostart = () => {
            console.log('🔊 Captura de áudio iniciada');
        };
        
        this.recognition.onaudioend = () => {
            console.log('🔇 Captura de áudio encerrada');
        };
        
        this.recognition.onsoundstart = () => {
            console.log('📢 Som detectado!');
        };
        
        this.recognition.onsoundend = () => {
            console.log('🔇 Som encerrado');
        };
        
        this.recognition.onspeechstart = () => {
            console.log('🗣️ Fala detectada!');
        };
        
        this.recognition.onspeechend = () => {
            console.log('✋ Fala encerrada');
        };
        
        this.recognition.onnomatch = () => {
            console.log('❌ Nenhuma correspondência encontrada');
        };
        
        this.recognition.onresult = (event) => {
            console.log('📥 Evento onresult recebido!', event.results.length, 'resultados');
            this.handleRecognitionResult(event);
        };
        
        this.recognition.onerror = (event) => {
            console.error('❌ Speech recognition error:', event.error, event.message);
            this.updateVoiceStatus('error');
            
            // Log detalhado do erro
            switch(event.error) {
                case 'no-speech':
                    console.log('⚠️ Nenhuma fala detectada - microfone pode estar mudo ou não capturando');
                    break;
                case 'audio-capture':
                    console.log('❌ Erro de captura de áudio - microfone não acessível');
                    break;
                case 'not-allowed':
                    console.log('🚫 Permissão negada - usuário bloqueou microfone');
                    break;
                case 'network':
                    console.log('🌐 Erro de rede - necessário para Speech API');
                    break;
                case 'aborted':
                    console.log('🛑 Reconhecimento abortado');
                    break;
                case 'language-not-supported':
                    console.log('🌐 Idioma pt-BR pode não ser suportado');
                    break;
                default:
                    console.log('⚠️ Erro desconhecido:', event.error);
            }
            
            if (event.error === 'no-speech') {
                // Reiniciar após silêncio
                setTimeout(() => {
                    if (!this.wakeWordActive) this.startWakeWordListener();
                }, 500);
            }
        };
    }
    
    handleRecognitionResult(event) {
        console.log('📊 ========== PROCESSANDO RESULTADO ==========');
        console.log('📊 Tipo de evento:', event.type);
        console.log('📊 Result length:', event.results.length);
        console.log('📊 Resultado completo:', event);
        
        const results = event.results;
        const lastResult = results[results.length - 1];
        
        console.log('📊 lastResult:', lastResult);
        console.log('📊 lastResult[0]:', lastResult[0]);
        console.log('📊 transcript:', lastResult[0].transcript);
        console.log('📊 isFinal:', lastResult.isFinal);
        console.log('📊 confidence:', lastResult[0].confidence);
        
        const transcript = lastResult[0].transcript.trim().toLowerCase();
        const isFinal = lastResult.isFinal;
        
        // Log para debug
        console.log(`🎤 ${isFinal ? '[FINAL]' : '[INTERIM]'}: "${transcript}" (wakeWordActive: ${this.wakeWordActive})`);
        
        // Mostrar transcrição em tempo real na interface
        if (this.voiceStatus) {
            this.voiceStatus.innerHTML = isFinal ? 
                `<span style="color: #00ff88;">✅ Ouvido: "${transcript}"</span>` : 
                `<span style="color: #ffaa00;">🎤 Ouvindo: "${transcript}"</span>`;
        }
        
        // MODO ESPERA: Aguardando wake word
        if (!this.wakeWordActive) {
            if (isFinal && this.containsWakeWord(transcript)) {
                console.log('✅ Wake word detectada! Ativando modo de voz...');
                this.activateVoiceMode();
            } else if (isFinal) {
                console.log('⏳ Aguardando wake word...');
            }
            return;
        }
        
        // MODO ATIVO: Processando comandos
        if (isFinal) {
            // Verificar comandos de parada
            if (this.containsStopWord(transcript)) {
                console.log('👋 Comando de parada detectado');
                this.speak('Até logo! Estou aqui quando precisar.');
                this.deactivateVoiceMode();
                return;
            }
            
            // Verificar comandos especiais primeiro
            if (this.handleSpecialCommand(transcript)) {
                return;
            }
            
            // Enviar comando para processamento
            console.log('📤 Enviando comando:', transcript);
            this.processVoiceCommand(transcript);
        }
    }
    
    containsWakeWord(text) {
        return this.wakeWords.some(word => text.includes(word));
    }
    
    containsStopWord(text) {
        return this.stopWords.some(word => text.includes(word));
    }
    
    startWakeWordListener() {
        if (!this.recognition) {
            console.error('❌ Speech Recognition não inicializado');
            return;
        }
        
        // Verificar se já está ouvindo
        if (this.isListening) {
            console.log('⏸️ Já está ouvindo, ignorando start duplicado');
            return;
        }
        
        // Modo espera: aguardando wake word
        this.wakeWordActive = false;
        
        // Parar reconhecimento anterior se existir
        try {
            this.recognition.stop();
            console.log('⏹️ Reconhecimento anterior parado');
        } catch (e) {
            // Ignora erro se não estava rodando
        }
        
        // Aguardar antes de reiniciar
        setTimeout(() => {
            try {
                console.log('▶️ Tentando iniciar reconhecimento...');
                console.log('   Estado isListening antes:', this.isListening);
                this.recognition.start();
                console.log('✅ Reconhecimento iniciado com sucesso!');
                this.updateVoiceStatus('waiting-wake');
                console.log('✅ 👂 Aguardando wake word:');
                console.log('   - Diga "Jarvis"');
                console.log('   - Diga "Assistente"');
                console.log('   - Diga "Computador"');
                console.log('   - Diga "Ei assistente"');
                console.log('');
                console.log('💡 DICA: Se não detectar, tente clicar em "🧪 Teste Manual"');
            } catch (e) {
                console.error('❌ Erro ao iniciar reconhecimento:', e);
                console.error('   Possíveis causas:');
                console.error('   1. Microfone não permitido');
                console.error('   2. Outra aba está usando o microfone');
                console.error('   3. Navegador não suporta Speech API');
                console.error('   4. Erro específico:', e.name, e.message);
                
                this.updateVoiceStatus('error');
                if (this.voiceStatus) {
                    this.voiceStatus.innerHTML = '<span style="color: #ff6b6b;">Erro ao iniciar. Recarregue a página e permita o microfone.</span>';
                }
            }
        }, 500);
    }
    
    stopWakeWordListener() {
        this.wakeWordActive = false;
        if (this.recognition) {
            try {
                this.recognition.stop();
            } catch (e) {}
        }
    }
    
    activateVoiceMode() {
        this.wakeWordActive = true;
        this.updateVoiceStatus('active');
        
        // Parar reconhecimento atual para evitar conflitos
        try {
            this.recognition.stop();
        } catch (e) {}
        
        // Saudação inicial
        const greetings = [
            'Olá! Estou ouvindo.',
            'Sim? Como posso ajudar?',
            'Estou aqui. O que deseja?',
            'Às suas ordens.',
            'Olá! Diga seu comando.'
        ];
        const greeting = greetings[Math.floor(Math.random() * greetings.length)];
        
        // Falar saudação e depois reiniciar reconhecimento
        this.speak(greeting).then(() => {
            // Reiniciar reconhecimento após falar
            setTimeout(() => {
                try {
                    this.recognition.start();
                    console.log('🎤 Reconhecimento reiniciado no modo ativo. Fale seu comando!');
                } catch (e) {
                    console.error('❌ Erro ao reiniciar reconhecimento:', e);
                }
            }, 500);
        });
        
        // Efeito visual de ativação
        this.showActivationEffect();
    }
    
    deactivateVoiceMode() {
        this.wakeWordActive = false;
        this.stopAudioVisualization();
        this.updateVoiceStatus('waiting-wake');
        
        // Reiniciar modo de espera após a fala terminar
        setTimeout(() => {
            this.startWakeWordListener();
        }, 1000);
    }
    
    // ==================== SPEECH SYNTHESIS ====================
    
    setupSpeechSynthesis() {
        // Carregar vozes disponíveis
        const loadVoices = () => {
            const voices = this.synthesis.getVoices();
            
            // Preferir vozes em português brasileiro
            this.voice = voices.find(v => 
                v.lang.includes('pt-BR') || 
                v.lang.includes('pt_BR')
            );
            
            // Fallback para qualquer voz em português
            if (!this.voice) {
                this.voice = voices.find(v => v.lang.includes('pt'));
            }
            
            // Último fallback
            if (!this.voice && voices.length > 0) {
                this.voice = voices[0];
            }
        };
        
        loadVoices();
        
        // As vozes podem carregar assincronamente
        if (speechSynthesis.onvoiceschanged !== undefined) {
            speechSynthesis.onvoiceschanged = loadVoices;
        }
    }
    
    speak(text, options = {}) {
        return new Promise((resolve) => {
            if (!this.synthesis) {
                resolve();
                return;
            }
            
            // Parar fala anterior
            this.synthesis.cancel();
            
            const utterance = new SpeechSynthesisUtterance(text);
            
            if (this.voice) {
                utterance.voice = this.voice;
            }
            
            utterance.lang = 'pt-BR';
            utterance.rate = options.rate || 1.0;
            utterance.pitch = options.pitch || 1.0;
            utterance.volume = options.volume || 1.0;
            
            utterance.onstart = () => {
                this.isSpeaking = true;
                this.updateVoiceStatus('speaking');
            };
            
            utterance.onend = () => {
                this.isSpeaking = false;
                this.updateVoiceStatus(this.wakeWordActive ? 'active' : 'waiting-wake');
                resolve();
            };
            
            utterance.onerror = (event) => {
                console.error('Speech synthesis error:', event);
                this.isSpeaking = false;
                resolve();
            };
            
            this.synthesis.speak(utterance);
        });
    }
    
    stopSpeaking() {
        if (this.synthesis) {
            this.synthesis.cancel();
        }
        this.isSpeaking = false;
    }
    
    // ==================== INTERFACE DE VOZ ====================
    
    createVoiceUI() {
        // Container principal de voz
        const voiceContainer = document.createElement('div');
        voiceContainer.id = 'voiceContainer';
        voiceContainer.className = 'voice-container';
        
        // Botão de voz
        this.voiceButton = document.createElement('button');
        this.voiceButton.id = 'voiceBtn';
        this.voiceButton.className = 'voice-btn';
        this.voiceButton.innerHTML = '<i class="fas fa-microphone"></i>';
        this.voiceButton.title = 'Ativar modo de voz (diga "Jarvis")';
        this.voiceButton.onclick = () => this.toggleVoiceMode();
        
        // Canvas para visualização de ondas
        this.waveCanvas = document.createElement('canvas');
        this.waveCanvas.id = 'voiceWaveCanvas';
        this.waveCanvas.className = 'voice-wave-canvas';
        this.waveCanvas.width = 200;
        this.waveCanvas.height = 60;
        
        // Status
        this.voiceStatus = document.createElement('div');
        this.voiceStatus.id = 'voiceStatus';
        this.voiceStatus.className = 'voice-status';
        this.voiceStatus.textContent = 'Diga "Jarvis" para ativar';
        
        // Indicador de estado
        const stateIndicator = document.createElement('div');
        stateIndicator.id = 'voiceStateIndicator';
        stateIndicator.className = 'voice-state-indicator';
        
        // Botão de teste manual (para diagnóstico)
        const testButton = document.createElement('button');
        testButton.textContent = '🧪 Teste Manual';
        testButton.style.cssText = `
            background: rgba(255, 170, 0, 0.2);
            border: 1px solid #ffaa00;
            color: #ffaa00;
            padding: 5px 10px;
            border-radius: 5px;
            cursor: pointer;
            font-size: 11px;
            margin-top: 5px;
        `;
        testButton.onclick = () => {
            console.log('🧪 TESTE MANUAL ATIVADO');
            this.activateVoiceMode();
        };
        
        voiceContainer.appendChild(this.waveCanvas);
        voiceContainer.appendChild(this.voiceButton);
        voiceContainer.appendChild(stateIndicator);
        voiceContainer.appendChild(this.voiceStatus);
        voiceContainer.appendChild(testButton);
        
        // Adicionar ao DOM (antes do input-area)
        const inputArea = document.querySelector('.input-area');
        if (inputArea) {
            inputArea.insertBefore(voiceContainer, inputArea.firstChild);
        }
        
        // Configurar canvas
        this.waveContext = this.waveCanvas.getContext('2d');
        this.drawIdleWaves();
    }
    
    updateVoiceStatus(state) {
        const statusMap = {
            'idle': 'Pronto',
            'waiting-wake': 'Diga "Jarvis" para ativar',
            'listening': 'Ouvindo...',
            'active': 'Modo voz ativo - fale seu comando',
            'speaking': 'Falando...',
            'processing': 'Processando...',
            'error': 'Erro - tente novamente'
        };
        
        if (this.voiceStatus) {
            this.voiceStatus.textContent = statusMap[state] || state;
        }
        
        // Atualizar indicador visual
        const indicator = document.getElementById('voiceStateIndicator');
        const btn = document.getElementById('voiceBtn');
        
        if (indicator) {
            indicator.className = 'voice-state-indicator ' + state;
        }
        
        if (btn) {
            btn.className = 'voice-btn ' + state;
        }
        
        // Animações baseadas no estado
        switch (state) {
            case 'listening':
            case 'active':
                this.startAudioVisualization();
                break;
            case 'speaking':
                this.startSpeakingVisualization();
                break;
            default:
                this.stopAudioVisualization();
                break;
        }
    }
    
    toggleVoiceMode() {
        if (this.wakeWordActive) {
            this.deactivateVoiceMode();
        } else {
            this.speak('Modo de voz ativado. Como posso ajudar?');
            this.activateVoiceMode();
        }
    }
    
    // ==================== VISUALIZAÇÃO DE ÁUDIO ====================
    
    startAudioVisualization() {
        if (!this.waveContext) return;
        
        this.visualizationActive = true;
        this.animateWaves();
    }
    
    startSpeakingVisualization() {
        if (!this.waveContext) return;
        
        this.visualizationActive = true;
        this.animateSpeakingWaves();
    }
    
    stopAudioVisualization() {
        this.visualizationActive = false;
        this.drawIdleWaves();
    }
    
    animateWaves() {
        if (!this.visualizationActive) return;
        
        const ctx = this.waveContext;
        const canvas = this.waveCanvas;
        const width = canvas.width;
        const height = canvas.height;
        
        ctx.clearRect(0, 0, width, height);
        
        // Ondas animadas para indicar "ouvindo"
        const time = Date.now() / 200;
        const colors = ['#00d4ff', '#0099ff', '#00ffcc'];
        
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.strokeStyle = colors[i];
            ctx.lineWidth = 2;
            
            for (let x = 0; x < width; x++) {
                const amplitude = 15 + Math.sin(time + i) * 10;
                const frequency = 0.02 + i * 0.005;
                const y = height / 2 + Math.sin(x * frequency + time + i * 2) * amplitude;
                
                if (x === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }
            
            ctx.stroke();
        }
        
        requestAnimationFrame(() => this.animateWaves());
    }
    
    animateSpeakingWaves() {
        if (!this.visualizationActive) return;
        
        const ctx = this.waveContext;
        const canvas = this.waveCanvas;
        const width = canvas.width;
        const height = canvas.height;
        
        ctx.clearRect(0, 0, width, height);
        
        // Barras de equalizador animadas
        const time = Date.now() / 100;
        const barCount = 20;
        const barWidth = width / barCount;
        
        for (let i = 0; i < barCount; i++) {
            const barHeight = Math.abs(Math.sin(time + i * 0.5)) * (height - 10) + 5;
            const x = i * barWidth;
            const y = (height - barHeight) / 2;
            
            const gradient = ctx.createLinearGradient(x, y, x, y + barHeight);
            gradient.addColorStop(0, '#00ff88');
            gradient.addColorStop(0.5, '#00d4ff');
            gradient.addColorStop(1, '#0099ff');
            
            ctx.fillStyle = gradient;
            ctx.fillRect(x + 2, y, barWidth - 4, barHeight);
        }
        
        requestAnimationFrame(() => this.animateSpeakingWaves());
    }
    
    drawIdleWaves() {
        if (!this.waveContext) return;
        
        const ctx = this.waveContext;
        const canvas = this.waveCanvas;
        const width = canvas.width;
        const height = canvas.height;
        
        ctx.clearRect(0, 0, width, height);
        
        // Linha suave quando inativo
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(0, 212, 255, 0.3)';
        ctx.lineWidth = 2;
        
        for (let x = 0; x < width; x++) {
            const y = height / 2 + Math.sin(x * 0.05) * 5;
            if (x === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        
        ctx.stroke();
    }
    
    showActivationEffect() {
        const container = document.querySelector('.main-content');
        if (!container) return;
        
        // Adicionar classe de ativação
        container.classList.add('voice-active');
        
        // Remover após alguns segundos
        setTimeout(() => {
            container.classList.remove('voice-active');
        }, 3000);
    }
    
    // ==================== PROCESSAMENTO DE COMANDOS ====================
    
    async processVoiceCommand(command) {
        console.log('⚙️ Processando comando de voz:', command);
        this.updateVoiceStatus('processing');
        
        // VERIFICAR SE TEM CHAVE DA API
        const hasOpenAIKey = typeof CONFIG !== 'undefined' && CONFIG.OPENAI_API_KEY && CONFIG.OPENAI_API_KEY.length > 10;
        
        if (!hasOpenAIKey) {
            console.log('⚠️ Sem chave OpenAI - usando respostas offline');
            
            // Mostrar alerta apenas uma vez
            if (!this.apiWarningShown) {
                this.apiWarningShown = true;
                console.warn('⚠️⚠️⚠️ ATENÇÃO: Chave OpenAI não configurada! ⚠️⚠️⚠️');
                console.warn('Para respostas inteligentes com GPT:');
                console.warn('1. Acesse https://platform.openai.com/api-keys');
                console.warn('2. Crie uma chave de API');
                console.warn('3. Cole no arquivo config.js em OPENAI_API_KEY');
            }
            
            // RESPOSTAS OFFLINE (funcionam sem API)
            const response = this.getOfflineResponse(command);
            
            // Mostrar na interface
            this.assistant.appendMessage('user', this.assistant.escapeHtml(command));
            this.assistant.appendMessage('assistant', response);
            
            // Falar resposta
            await this.speak(this.cleanTextForSpeech(response));
            
            // Voltar ao modo de escuta
            setTimeout(() => {
                this.restartListening();
            }, 500);
            
            return;
        }
        
        // COM API - fluxo normal
        const input = document.getElementById('messageInput');
        if (input) {
            input.value = command;
            
            try {
                await this.assistant.sendMessage();
                
                setTimeout(async () => {
                    const lastMessage = this.getLastAssistantMessage();
                    if (lastMessage) {
                        console.log('🗣️ Falando resposta:', lastMessage.substring(0, 50) + '...');
                        await this.speak(this.cleanTextForSpeech(lastMessage));
                    }
                    
                    setTimeout(() => {
                        this.restartListening();
                    }, 500);
                }, 2500);
                
            } catch (error) {
                console.error('❌ Erro ao processar comando:', error);
                
                // Fallback para resposta offline em caso de erro
                const fallbackResponse = this.getOfflineResponse(command);
                this.assistant.appendMessage('assistant', fallbackResponse);
                await this.speak(this.cleanTextForSpeech(fallbackResponse));
                
                setTimeout(() => {
                    this.restartListening();
                }, 500);
            }
        }
    }
    
    getOfflineResponse(command) {
        const lowerCmd = command.toLowerCase();
        
        // Respostas pré-programadas (funcionam sem internet/API)
        const responses = {
            'oi': 'Olá! Como posso ajudar você hoje?',
            'olá': 'Olá! Estou aqui para ajudar.',
            'tudo bem': 'Tudo ótimo! E com você?',
            'bom dia': 'Bom dia! Como posso ser útil?',
            'boa tarde': 'Boa tarde! Em que posso ajudar?',
            'boa noite': 'Boa noite! Como posso ajudar?',
            'obrigado': 'De nada! Estou aqui quando precisar.',
            'valeu': 'Por nada! 😊',
            'como você está': 'Estou funcionando perfeitamente! Obrigado por perguntar.',
            'quem é você': 'Sou JARVIS, seu assistente virtual inteligente! Posso ajudar com informações, clima, hora e muito mais.',
            'o que você faz': 'Posso responder perguntas, informar hora e data, prever o clima, e conversar com você!',
            'clima': 'Para saber o clima, me diga o nome da cidade. Exemplo: "Qual o clima em São Paulo?"',
            'tempo': 'Posso consultar o clima! Qual cidade você quer saber?',
            'hora': () => {
                const now = new Date();
                return `Agora são ${now.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})}.`;
            },
            'data': () => {
                const now = new Date();
                return `Hoje é ${now.toLocaleDateString('pt-BR', {weekday: 'long', day: 'numeric', month: 'long'})}.`;
            },
            'help': 'Diga "hora" para saber as horas, "data" para a data, ou qualquer pergunta!',
            'ajuda': 'Posso ajudar com: hora, data, clima, ou responder perguntas gerais. O que deseja?'
        };
        
        // Procurar palavras-chave
        for (const [keyword, response] of Object.entries(responses)) {
            if (lowerCmd.includes(keyword)) {
                return typeof response === 'function' ? response() : response;
            }
        }
        
        // Resposta genérica para comandos não reconhecidos
        return `Você disse: "${command}". Para respostas mais inteligentes, adicione sua chave da API OpenAI no arquivo config.js. Posso ajudar com hora, data, ou clima de qualquer cidade!`;
    }
    
    getLastAssistantMessage() {
        const messages = document.querySelectorAll('.message.assistant .message-content');
        if (messages.length > 0) {
            return messages[messages.length - 1].textContent;
        }
        return null;
    }
    
    cleanTextForSpeech(text) {
        // Remover caracteres especiais para melhor pronúncia
        return text
            .replace(/[\*\#\`\_\[\]\(\)]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
    }
    
    // ==================== COMANDOS ESPECIAIS ====================
    
    handleSpecialCommand(command) {
        const lowerCommand = command.toLowerCase();
        
        // Comando: Que horas são?
        if (lowerCommand.includes('que horas') || lowerCommand.includes('horario') || lowerCommand.includes('horário')) {
            const now = new Date();
            const timeString = now.toLocaleTimeString('pt-BR', { 
                hour: '2-digit', 
                minute: '2-digit' 
            });
            this.speak(`Agora são ${timeString}.`).then(() => {
                setTimeout(() => this.restartListening(), 500);
            });
            return true;
        }
        
        // Comando: Que dia é hoje?
        if (lowerCommand.includes('que dia') || lowerCommand.includes('data') || lowerCommand.includes('hoje')) {
            const now = new Date();
            const dateString = now.toLocaleDateString('pt-BR', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
            });
            this.speak(`Hoje é ${dateString}.`).then(() => {
                setTimeout(() => this.restartListening(), 500);
            });
            return true;
        }
        
        // Comando: Como está o clima (sem cidade especificada)
        if (lowerCommand.includes('clima aqui') || lowerCommand.includes('tempo aqui')) {
            this.speak('Para qual cidade você gostaria de saber o clima?').then(() => {
                setTimeout(() => this.restartListening(), 500);
            });
            return true;
        }
        
        return false;
    }
    
    // ==================== UTILITÁRIOS ====================
    
    restartListening() {
        // Reiniciar reconhecimento após falar
        try {
            this.recognition.start();
            this.updateVoiceStatus('active');
            console.log('🎤 Pronto para próximo comando.');
        } catch (e) {
            console.error('❌ Erro ao reiniciar escuta:', e);
        }
    }
    
    // ==================== DIAGNÓSTICO ====================
    
    async startAudioLevelCheck() {
        // Criar indicador visual de nível de áudio real
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const analyser = audioContext.createAnalyser();
            const microphone = audioContext.createMediaStreamSource(stream);
            microphone.connect(analyser);
            
            analyser.fftSize = 256;
            const dataArray = new Uint8Array(analyser.frequencyBinCount);
            
            // Criar elemento visual
            const indicator = document.createElement('div');
            indicator.id = 'audioLevelIndicator';
            indicator.style.cssText = `
                position: fixed;
                top: 10px;
                right: 10px;
                width: 200px;
                height: 20px;
                background: rgba(0,0,0,0.5);
                border-radius: 10px;
                padding: 5px;
                z-index: 10000;
                border: 1px solid #00d4ff;
            `;
            
            const bar = document.createElement('div');
            bar.style.cssText = `
                height: 100%;
                background: linear-gradient(90deg, #00ff88, #00d4ff);
                border-radius: 5px;
                width: 0%;
                transition: width 0.1s;
            `;
            
            const label = document.createElement('div');
            label.textContent = 'Nível do Microfone';
            label.style.cssText = `
                color: #00d4ff;
                font-size: 10px;
                text-align: center;
                margin-bottom: 3px;
            `;
            
            indicator.appendChild(label);
            indicator.appendChild(bar);
            document.body.appendChild(indicator);
            
            const checkLevel = () => {
                analyser.getByteFrequencyData(dataArray);
                const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
                const percentage = Math.min(100, (average / 128) * 100);
                bar.style.width = percentage + '%';
                
                if (percentage > 10) {
                    console.log('📊 Nível de áudio detectado:', percentage.toFixed(1) + '%');
                }
                
                requestAnimationFrame(checkLevel);
            };
            
            checkLevel();
            console.log('📊 Indicador de nível de áudio ativado - fale para ver a barra subir');
            
        } catch (err) {
            console.error('❌ Erro ao criar indicador de áudio:', err);
        }
    }
}

// Exportar classe
window.VoiceSystem = VoiceSystem;
