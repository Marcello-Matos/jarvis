// ============================================
// PUSH-TO-TALK - Solução simplificada de voz
// Funciona com clique direto, sem wake word
// ============================================

(function() {
    'use strict';
    
    let recognition = null;
    let isRecording = false;
    
    // Criar botão flutuante grande
    function createPushToTalkButton() {
        const btn = document.createElement('button');
        btn.id = 'pushToTalkBtn';
        btn.innerHTML = '<i class="fas fa-microphone"></i><span>CLIQUE E FALE</span>';
        btn.style.cssText = `
            position: fixed;
            bottom: 30px;
            right: 30px;
            width: 180px;
            height: 180px;
            border-radius: 50%;
            background: linear-gradient(135deg, #00d4ff, #0099ff);
            border: 4px solid #00ff88;
            color: white;
            font-size: 14px;
            font-weight: bold;
            cursor: pointer;
            box-shadow: 0 0 40px rgba(0, 212, 255, 0.6);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 10px;
            z-index: 9999;
            transition: all 0.3s;
            text-align: center;
        `;
        
        const icon = btn.querySelector('i');
        icon.style.cssText = 'font-size: 50px; display: block;';
        
        const label = btn.querySelector('span');
        label.style.cssText = 'font-size: 13px; letter-spacing: 1px;';
        
        btn.onmouseenter = () => {
            btn.style.transform = 'scale(1.05)';
            btn.style.boxShadow = '0 0 60px rgba(0, 212, 255, 0.9)';
        };
        btn.onmouseleave = () => {
            if (!isRecording) {
                btn.style.transform = 'scale(1)';
                btn.style.boxShadow = '0 0 40px rgba(0, 212, 255, 0.6)';
            }
        };
        
        btn.onclick = toggleRecording;
        document.body.appendChild(btn);
        
        // Status text abaixo do botão
        const status = document.createElement('div');
        status.id = 'pttStatus';
        status.style.cssText = `
            position: fixed;
            bottom: 220px;
            right: 30px;
            width: 180px;
            text-align: center;
            color: #00d4ff;
            font-size: 14px;
            background: rgba(0,0,0,0.7);
            padding: 8px;
            border-radius: 8px;
            border: 1px solid rgba(0, 212, 255, 0.3);
            z-index: 9999;
        `;
        status.textContent = 'Clique para falar';
        document.body.appendChild(status);
        
        return btn;
    }
    
    function updateStatus(text, color = '#00d4ff') {
        const status = document.getElementById('pttStatus');
        if (status) {
            status.textContent = text;
            status.style.color = color;
        }
    }
    
    function setRecordingState(recording) {
        isRecording = recording;
        const btn = document.getElementById('pushToTalkBtn');
        if (!btn) return;
        
        if (recording) {
            btn.style.background = 'linear-gradient(135deg, #ff3333, #ff6b6b)';
            btn.style.borderColor = '#ff3333';
            btn.style.transform = 'scale(1.1)';
            btn.style.animation = 'pulse 1s infinite';
            btn.querySelector('span').textContent = 'OUVINDO...';
            updateStatus('🎤 Fale agora!', '#00ff88');
        } else {
            btn.style.background = 'linear-gradient(135deg, #00d4ff, #0099ff)';
            btn.style.borderColor = '#00ff88';
            btn.style.transform = 'scale(1)';
            btn.style.animation = 'none';
            btn.querySelector('span').textContent = 'CLIQUE E FALE';
            updateStatus('Clique para falar');
        }
    }
    
    // Adicionar animação pulse
    const styleSheet = document.createElement('style');
    styleSheet.textContent = `
        @keyframes pulse {
            0%, 100% { transform: scale(1.1); }
            50% { transform: scale(1.15); }
        }
    `;
    document.head.appendChild(styleSheet);
    
    function initRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (!SpeechRecognition) {
            updateStatus('❌ Navegador não suporta', '#ff3333');
            alert('Use Google Chrome ou Microsoft Edge para usar o microfone!');
            return null;
        }
        
        const rec = new SpeechRecognition();
        rec.continuous = false; // CRÍTICO: false para press-to-talk
        rec.interimResults = true;
        rec.lang = 'pt-BR';
        rec.maxAlternatives = 1;
        
        rec.onstart = () => {
            console.log('🎙️ [PTT] Reconhecimento iniciado');
            setRecordingState(true);
        };
        
        rec.onresult = (event) => {
            const lastResult = event.results[event.results.length - 1];
            const transcript = lastResult[0].transcript.trim();
            const isFinal = lastResult.isFinal;
            
            console.log(`🎤 [PTT] ${isFinal ? 'FINAL' : 'interim'}: "${transcript}"`);
            
            if (isFinal && transcript.length > 0) {
                updateStatus(`✅ "${transcript}"`, '#00ff88');
                processCommand(transcript);
            } else {
                updateStatus(`🎤 "${transcript}"`, '#ffaa00');
            }
        };
        
        rec.onerror = (event) => {
            console.error('❌ [PTT] Erro:', event.error);
            setRecordingState(false);
            
            const errors = {
                'no-speech': 'Nenhuma fala detectada. Tente novamente.',
                'audio-capture': 'Microfone não acessível.',
                'not-allowed': 'Permissão de microfone negada!',
                'network': 'Erro de rede. Verifique sua internet.',
                'aborted': 'Cancelado.'
            };
            
            updateStatus('❌ ' + (errors[event.error] || event.error), '#ff3333');
        };
        
        rec.onend = () => {
            console.log('⏹️ [PTT] Reconhecimento encerrado');
            setRecordingState(false);
        };
        
        return rec;
    }
    
    async function toggleRecording() {
        if (isRecording) {
            // Parar gravação
            if (recognition) {
                try { recognition.stop(); } catch(e) {}
            }
            return;
        }
        
        // Iniciar gravação
        if (!recognition) {
            recognition = initRecognition();
            if (!recognition) return;
        }
        
        try {
            // Pedir permissão primeiro
            await navigator.mediaDevices.getUserMedia({ audio: true });
            recognition.start();
        } catch (err) {
            console.error('❌ Erro ao iniciar:', err);
            updateStatus('❌ Permita o microfone!', '#ff3333');
            alert('Permita o acesso ao microfone para usar a voz!');
        }
    }
    
    function processCommand(command) {
        console.log('⚙️ [PTT] Processando:', command);
        
        const lowerCmd = command.toLowerCase();
        let response = '';
        
        // Comandos especiais
        if (lowerCmd.match(/horas?|horário/)) {
            const now = new Date();
            response = `Agora são ${now.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})}.`;
        } else if (lowerCmd.match(/dia|data|hoje/)) {
            const now = new Date();
            response = `Hoje é ${now.toLocaleDateString('pt-BR', {weekday: 'long', day: 'numeric', month: 'long'})}.`;
        } else if (lowerCmd.match(/^(oi|olá|ola|opa|e ai|eai)/)) {
            response = 'Olá! Como posso ajudar você?';
        } else if (lowerCmd.match(/bom dia/)) {
            response = 'Bom dia! Como posso ser útil?';
        } else if (lowerCmd.match(/boa tarde/)) {
            response = 'Boa tarde! Em que posso ajudar?';
        } else if (lowerCmd.match(/boa noite/)) {
            response = 'Boa noite! Como posso ajudar?';
        } else if (lowerCmd.match(/tudo bem|como vai|como você está/)) {
            response = 'Estou ótimo, obrigado! E você?';
        } else if (lowerCmd.match(/quem (é|e) você|seu nome/)) {
            response = 'Sou JARVIS, seu assistente virtual pessoal!';
        } else if (lowerCmd.match(/obrigad|valeu|thanks/)) {
            response = 'De nada! Sempre às ordens.';
        } else if (lowerCmd.match(/tchau|até logo|adeus/)) {
            response = 'Até logo! Estou aqui quando precisar.';
        } else if (lowerCmd.match(/me ouve|está me ouvindo|consegue me ouvir/)) {
            response = 'Sim! Estou ouvindo você perfeitamente! Pode me fazer qualquer pergunta.';
        } else if (lowerCmd.match(/teste/)) {
            response = 'Teste recebido com sucesso! Sistema funcionando perfeitamente.';
        } else {
            // Tentar usar API se disponível, senão resposta genérica
            if (typeof app !== 'undefined' && app.sendMessage) {
                const input = document.getElementById('messageInput');
                if (input) {
                    input.value = command;
                    app.sendMessage();
                    response = ''; // Resposta virá da API
                }
            }
            
            if (!response) {
                response = `Você disse: ${command}. Posso ajudar com hora, data, ou conversar com você!`;
            }
        }
        
        if (response) {
            // Adicionar mensagem ao chat se app existe
            if (typeof app !== 'undefined' && app.appendMessage) {
                try {
                    app.appendMessage('user', command);
                    app.appendMessage('assistant', response);
                } catch(e) { console.error(e); }
            }
            
            // Falar a resposta
            speak(response);
            updateStatus('🗣️ Respondendo...', '#00d4ff');
        }
    }
    
    function speak(text) {
        if (!window.speechSynthesis) return;
        
        window.speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'pt-BR';
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;
        
        // Tentar usar voz em português
        const voices = window.speechSynthesis.getVoices();
        const ptVoice = voices.find(v => v.lang.startsWith('pt'));
        if (ptVoice) utterance.voice = ptVoice;
        
        utterance.onend = () => {
            updateStatus('Clique para falar novamente');
        };
        
        window.speechSynthesis.speak(utterance);
    }
    
    // Inicializar quando DOM estiver pronto
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', createPushToTalkButton);
    } else {
        createPushToTalkButton();
    }
    
    // Tornar acessível globalmente
    window.PTT = {
        toggle: toggleRecording,
        speak: speak,
        process: processCommand
    };
    
    console.log('✅ Push-to-Talk carregado! Clique no botão azul no canto inferior direito.');
})();
