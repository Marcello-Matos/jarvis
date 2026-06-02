// ============================================
// AI BRAIN - Cérebro do JARVIS
// Suporta Google Gemini, OpenAI, Groq
// ============================================

class AIBrain {
    constructor() {
        this.conversationHistory = [];
        this.provider = this.detectProvider();
        this.honorific = 'senhor';
        
        console.log('🧠 AI Brain inicializado. Provider:', this.provider);
    }
    
    detectProvider() {
        if (typeof CONFIG === 'undefined') return null;
        
        if (CONFIG.GEMINI_API_KEY && CONFIG.GEMINI_API_KEY.length > 10) {
            return 'gemini';
        }
        if (CONFIG.OPENAI_API_KEY && CONFIG.OPENAI_API_KEY.length > 10) {
            return 'openai';
        }
        if (CONFIG.GROQ_API_KEY && CONFIG.GROQ_API_KEY.length > 10) {
            return 'groq';
        }
        return null;
    }
    
    hasAI() {
        return this.provider !== null;
    }
    
    async chat(userMessage) {
        this.provider = this.detectProvider();
        
        // Detectar gênero e ajustar tratamento
        this.honorific = 'senhor';
        if (window.genderDetector) {
            this.honorific = window.genderDetector.getHonorific();
        }
        
        // Adicionar contexto de tempo atual (Brasília)
        const now = new Date();
        const timeBrasilia = new Intl.DateTimeFormat('pt-BR', {
            timeZone: 'America/Sao_Paulo',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        }).format(now);
        
        const messageWithContext = `[CONTEXTO: Data e hora atual em Brasília: ${timeBrasilia}]\n\n${userMessage}`;
        
        // Adicionar ao histórico
        this.conversationHistory.push({
            role: 'user',
            content: messageWithContext
        });
        
        // Limitar histórico (últimas 10 mensagens)
        if (this.conversationHistory.length > 20) {
            this.conversationHistory = this.conversationHistory.slice(-20);
        }
        
        let response;
        try {
            switch (this.provider) {
                case 'gemini':
                    response = await this.chatGemini(userMessage);
                    break;
                case 'openai':
                    response = await this.chatOpenAI(userMessage);
                    break;
                case 'groq':
                    response = await this.chatGroq(userMessage);
                    break;
                default:
                    response = this.getOfflineResponse(userMessage);
            }
            
            // Adicionar resposta ao histórico
            this.conversationHistory.push({
                role: 'assistant',
                content: response
            });
            
            return response;
        } catch (error) {
            console.error('❌ Erro AI:', error);
            return `Senhor, a chave do Gemini está configurada, mas a API recusou a resposta agora. Erro técnico: ${error.message}. Verifique se a chave está ativa no Google AI Studio e se a API Gemini está habilitada.`;
        }
    }
    
    // ==================== GOOGLE GEMINI ====================
    
    async chatGemini(userMessage) {
        // Modelos disponíveis na API (verificados)
        const attempts = [
            { base: 'https://generativelanguage.googleapis.com/v1beta', model: 'gemini-2.5-flash' },
            { base: 'https://generativelanguage.googleapis.com/v1beta', model: 'gemini-2.0-flash' },
            { base: 'https://generativelanguage.googleapis.com/v1beta', model: 'gemini-flash-latest' }
        ];
        
        // Construir histórico no formato Gemini
        const contents = [];
        
        // System prompt como primeira mensagem (com tratamento ajustado por gênero)
        let systemPrompt = CONFIG.SYSTEM_PROMPT;
        if (this.honorific === 'senhora') {
            systemPrompt = systemPrompt.replace(/senhor/gi, 'senhora');
        }
        
        contents.push({
            role: 'user',
            parts: [{ text: systemPrompt }]
        });
        contents.push({
            role: 'model',
            parts: [{ text: 'Entendido! Sou JARVIS, pronto para ajudar. Como posso ser útil?' }]
        });
        
        // Adicionar histórico de conversação
        for (const msg of this.conversationHistory) {
            contents.push({
                role: msg.role === 'user' ? 'user' : 'model',
                parts: [{ text: msg.content }]
            });
        }
        
        let lastError = null;
        
        for (const attempt of attempts) {
            const model = attempt.model;
            try {
                const url = `${attempt.base}/models/${model}:generateContent?key=${CONFIG.GEMINI_API_KEY}`;
                console.log('🤖 Tentando Gemini com modelo:', model);
                
                const response = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: contents,
                        generationConfig: {
                            temperature: CONFIG.TEMPERATURE || 0.8,
                            maxOutputTokens: CONFIG.MAX_TOKENS || 1000,
                            topP: 0.95
                        },
                        safetySettings: [
                            { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
                            { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
                            { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
                            { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' }
                        ]
                    })
                });
                
                if (!response.ok) {
                    const errorText = await response.text();
                    console.error(`Gemini error (${model}):`, errorText);
                    lastError = new Error(`${response.status} - ${errorText.substring(0, 180)}`);
                    continue;
                }
                
                const data = await response.json();
                
                if (data.candidates && data.candidates[0]?.content?.parts?.[0]?.text) {
                    return data.candidates[0].content.parts[0].text.trim();
                }
                
                lastError = new Error('Resposta vazia do Gemini');
            } catch (error) {
                console.error(`Erro ao tentar modelo ${model}:`, error);
                lastError = error;
            }
        }
        
        throw lastError || new Error('Nenhum modelo Gemini respondeu');
    }
    
    // ==================== OPENAI ====================
    
    async chatOpenAI(userMessage) {
        // Ajustar tratamento por gênero
        let systemPrompt = CONFIG.SYSTEM_PROMPT;
        if (this.honorific === 'senhora') {
            systemPrompt = systemPrompt.replace(/senhor/gi, 'senhora');
        }
        
        const messages = [
            { role: 'system', content: systemPrompt },
            ...this.conversationHistory.slice(-10)
        ];
        
        const response = await fetch(`${CONFIG.OPENAI_BASE_URL}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${CONFIG.OPENAI_API_KEY}`
            },
            body: JSON.stringify({
                model: CONFIG.OPENAI_MODEL,
                messages: messages,
                temperature: CONFIG.TEMPERATURE,
                max_tokens: CONFIG.MAX_TOKENS
            })
        });
        
        if (!response.ok) throw new Error(`OpenAI error: ${response.status}`);
        
        const data = await response.json();
        return data.choices[0].message.content.trim();
    }
    
    // ==================== GROQ ====================
    
    async chatGroq(userMessage) {
        // Ajustar tratamento por gênero
        let systemPrompt = CONFIG.SYSTEM_PROMPT;
        if (this.honorific === 'senhora') {
            systemPrompt = systemPrompt.replace(/senhor/gi, 'senhora');
        }
        
        const messages = [
            { role: 'system', content: systemPrompt },
            ...this.conversationHistory.slice(-10)
        ];
        
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${CONFIG.GROQ_API_KEY}`
            },
            body: JSON.stringify({
                model: 'llama-3.1-70b-versatile',
                messages: messages,
                temperature: CONFIG.TEMPERATURE,
                max_tokens: CONFIG.MAX_TOKENS
            })
        });
        
        if (!response.ok) throw new Error(`Groq error: ${response.status}`);
        
        const data = await response.json();
        return data.choices[0].message.content.trim();
    }
    
    // ==================== CLIMA ====================
    
    async getWeather(city) {
        if (!CONFIG.OPENWEATHER_API_KEY || CONFIG.OPENWEATHER_API_KEY.length < 10) {
            return null;
        }
        
        try {
            const url = `${CONFIG.OPENWEATHER_BASE_URL}/weather?q=${encodeURIComponent(city)}&appid=${CONFIG.OPENWEATHER_API_KEY}&units=metric&lang=pt_br`;
            const response = await fetch(url);
            
            if (!response.ok) return null;
            
            const data = await response.json();
            return {
                city: data.name,
                country: data.sys.country,
                temp: Math.round(data.main.temp),
                feels_like: Math.round(data.main.feels_like),
                description: data.weather[0].description,
                humidity: data.main.humidity,
                wind: data.wind.speed
            };
        } catch (e) {
            console.error('Erro clima:', e);
            return null;
        }
    }
    
    // ==================== RESPOSTAS OFFLINE ====================
    
    getOfflineResponse(command) {
        const lowerCmd = command.toLowerCase();
        
        if (lowerCmd.match(/horas?|horário/)) {
            const now = new Date();
            const time = new Intl.DateTimeFormat('pt-BR', {
                timeZone: 'America/Sao_Paulo',
                hour: '2-digit',
                minute: '2-digit',
                hour12: false
            }).format(now);
            return `Agora são ${time}.`;
        }
        if (lowerCmd.match(/dia|data|hoje/)) {
            const now = new Date();
            const date = new Intl.DateTimeFormat('pt-BR', {
                timeZone: 'America/Sao_Paulo',
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            }).format(now);
            return `Hoje é ${date}.`;
        }
        if (lowerCmd.match(/^(oi|olá|ola|opa|e ai|eai)/)) {
            return 'Olá! Como posso ajudar você, senhor?';
        }
        if (lowerCmd.match(/bom dia/)) return 'Bom dia! Em que posso ser útil?';
        if (lowerCmd.match(/boa tarde/)) return 'Boa tarde! Como posso ajudar?';
        if (lowerCmd.match(/boa noite/)) return 'Boa noite! Sempre às ordens.';
        if (lowerCmd.match(/tudo bem|como vai|como você está/)) return 'Estou ótimo, obrigado! E o senhor?';
        if (lowerCmd.match(/quem (é|e) você|seu nome/)) return 'Sou JARVIS, seu assistente virtual pessoal!';
        if (lowerCmd.match(/obrigad|valeu|thanks/)) return 'De nada! Sempre às ordens.';
        if (lowerCmd.match(/tchau|até logo|adeus/)) return 'Até logo, senhor! Estou aqui quando precisar.';
        if (lowerCmd.match(/me ouve|está me ouvindo|consegue me ouvir/)) {
            return 'Sim! Estou ouvindo perfeitamente. Pode falar comigo.';
        }
        
        return `Para conversar de forma completa, preciso de uma chave de API configurada. Por enquanto, posso ajudar com hora, data e saudações. Você disse: "${command}".`;
    }
    
    clearHistory() {
        this.conversationHistory = [];
        console.log('🧹 Histórico de conversação limpo');
    }
}

// Exportar globalmente
window.aiBrain = new AIBrain();
console.log('✅ JARVIS Brain carregado!', window.aiBrain.hasAI() ? `Usando ${window.aiBrain.provider}` : 'Modo offline (sem API)');
