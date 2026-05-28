// ============================================
// APLICAÇÃO PRINCIPAL - Assistente Virtual
// ============================================

class VirtualAssistant {
    constructor() {
        this.messagesContainer = document.getElementById('messagesContainer');
        this.messageInput = document.getElementById('messageInput');
        this.sendBtn = document.getElementById('sendBtn');
        this.loadingOverlay = document.getElementById('loadingOverlay');
        this.chatHistory = document.getElementById('chatHistory');
        this.chatTitle = document.getElementById('chatTitle');
        this.welcomeScreen = document.getElementById('welcomeScreen');
        this.sidebar = document.querySelector('.sidebar');

        this.chats = this.loadChats();
        this.currentChatId = null;
        this.isProcessing = false;

        this.init();
    }

    init() {
        this.renderChatHistory();
        if (this.chats.length === 0) {
            this.newChat();
        } else {
            this.loadChat(this.chats[0].id);
        }
    }

    // ==================== GERENCIAMENTO DE CHATS ====================

    newChat() {
        const chat = {
            id: Date.now().toString(),
            title: 'Novo Chat',
            messages: [],
            createdAt: new Date().toISOString()
        };
        this.chats.unshift(chat);
        this.saveChats();
        this.renderChatHistory();
        this.loadChat(chat.id);
    }

    loadChat(chatId) {
        this.currentChatId = chatId;
        const chat = this.chats.find(c => c.id === chatId);
        if (!chat) return;

        this.chatTitle.textContent = chat.title;
        this.renderMessages(chat.messages);
        this.updateActiveChat();

        if (this.welcomeScreen) {
            this.welcomeScreen.style.display = chat.messages.length === 0 ? 'flex' : 'none';
        }
    }

    saveCurrentChat() {
        const chat = this.chats.find(c => c.id === this.currentChatId);
        if (chat) {
            const messageElements = this.messagesContainer.querySelectorAll('.message');
            chat.messages = [];
            messageElements.forEach(el => {
                const isUser = el.classList.contains('user');
                const content = el.querySelector('.message-content').innerHTML;
                chat.messages.push({ role: isUser ? 'user' : 'assistant', content });
            });
            this.saveChats();
        }
    }

    updateChatTitle(firstMessage) {
        const chat = this.chats.find(c => c.id === this.currentChatId);
        if (chat && chat.title === 'Novo Chat') {
            chat.title = firstMessage.substring(0, 30) + (firstMessage.length > 30 ? '...' : '');
            this.chatTitle.textContent = chat.title;
            this.saveChats();
            this.renderChatHistory();
        }
    }

    clearChat() {
        const chat = this.chats.find(c => c.id === this.currentChatId);
        if (chat) {
            chat.messages = [];
            this.saveChats();
            this.renderMessages([]);
            if (this.welcomeScreen) {
                this.welcomeScreen.style.display = 'flex';
            }
        }
    }

    deleteChat(chatId, event) {
        event.stopPropagation();
        this.chats = this.chats.filter(c => c.id !== chatId);
        this.saveChats();
        this.renderChatHistory();
        if (this.currentChatId === chatId && this.chats.length > 0) {
            this.loadChat(this.chats[0].id);
        } else if (this.chats.length === 0) {
            this.newChat();
        }
    }

    // ==================== RENDERIZAÇÃO ====================

    renderChatHistory() {
        this.chatHistory.innerHTML = this.chats.map(chat => `
            <div class="chat-item ${chat.id === this.currentChatId ? 'active' : ''}" 
                 onclick="app.loadChat('${chat.id}')">
                <i class="fas fa-comment"></i>
                <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${this.escapeHtml(chat.title)}</span>
                <i class="fas fa-times" onclick="app.deleteChat('${chat.id}', event)" 
                   style="opacity:0.6;font-size:12px;cursor:pointer;"
                   onmouseover="this.style.opacity='1'" onmouseout="this.style.opacity='0.6'"></i>
            </div>
        `).join('');
    }

    updateActiveChat() {
        document.querySelectorAll('.chat-item').forEach(item => {
            item.classList.toggle('active', item.onclick.toString().includes(this.currentChatId));
        });
    }

    renderMessages(messages) {
        this.messagesContainer.innerHTML = '';
        if (messages.length === 0) {
            if (this.welcomeScreen) {
                this.messagesContainer.appendChild(this.welcomeScreen);
                this.welcomeScreen.style.display = 'flex';
            }
            return;
        }

        messages.forEach(msg => {
            this.appendMessage(msg.role, msg.content, false);
        });
        this.scrollToBottom();
    }

    appendMessage(role, content, save = true) {
        if (this.welcomeScreen) {
            this.welcomeScreen.style.display = 'none';
        }

        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${role}`;
        messageDiv.innerHTML = `
            <div class="message-avatar">
                <i class="fas ${role === 'user' ? 'fa-user' : 'fa-robot'}"></i>
            </div>
            <div class="message-content">${content}</div>
        `;

        this.messagesContainer.appendChild(messageDiv);
        this.scrollToBottom();

        if (save) {
            this.saveCurrentChat();
        }
    }

    showTypingIndicator() {
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message bot';
        typingDiv.id = 'typingIndicator';
        typingDiv.innerHTML = `
            <div class="message-avatar">
                <i class="fas fa-robot"></i>
            </div>
            <div class="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
            </div>
        `;
        this.messagesContainer.appendChild(typingDiv);
        this.scrollToBottom();
    }

    hideTypingIndicator() {
        const indicator = document.getElementById('typingIndicator');
        if (indicator) indicator.remove();
    }

    scrollToBottom() {
        this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    }

    // ==================== INTERAÇÃO DO USUÁRIO ====================

    handleKeyDown(event) {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            this.sendMessage();
        }
    }

    autoResize(textarea) {
        textarea.style.height = 'auto';
        textarea.style.height = Math.min(textarea.scrollHeight, 200) + 'px';
    }

    sendQuickMessage(text) {
        this.messageInput.value = text;
        this.sendMessage();
    }

    async sendMessage() {
        const text = this.messageInput.value.trim();
        if (!text || this.isProcessing) return;

        this.messageInput.value = '';
        this.messageInput.style.height = 'auto';
        this.appendMessage('user', this.escapeHtml(text));
        this.updateChatTitle(text);

        this.isProcessing = true;
        this.sendBtn.disabled = true;
        this.showTypingIndicator();

        try {
            const response = await this.processMessage(text);
            this.hideTypingIndicator();
            this.appendMessage('assistant', response);
        } catch (error) {
            this.hideTypingIndicator();
            this.appendMessage('assistant', this.createErrorMessage('Erro ao processar mensagem: ' + error.message));
        } finally {
            this.isProcessing = false;
            this.sendBtn.disabled = false;
            this.messageInput.focus();
        }
    }

    toggleSidebar() {
        this.sidebar.classList.toggle('open');
    }

    // ==================== PROCESSAMENTO DE MENSAGENS ====================

    async processMessage(text) {
        const lowerText = text.toLowerCase();

        // Detectar intenção de clima
        if (this.isWeatherQuery(lowerText)) {
            const city = this.extractCity(text);
            if (city) {
                return await this.getWeather(city);
            }
        }

        // Detectar intenção de restaurantes
        if (this.isRestaurantQuery(lowerText)) {
            const location = this.extractLocation(text);
            const cuisine = this.extractCuisine(text);
            if (location) {
                return await this.getRestaurants(location, cuisine);
            }
        }

        // Fallback para OpenAI
        return await this.getOpenAIResponse(text);
    }

    isWeatherQuery(text) {
        const weatherKeywords = ['clima', 'tempo', 'temperatura', 'previsão', 'previsao', 'está fazendo', 'esta fazendo', 'graus', 'celsius'];
        return weatherKeywords.some(kw => text.includes(kw));
    }

    isRestaurantQuery(text) {
        const restaurantKeywords = ['restaurante', 'restaurantes', 'comer', 'jantar', 'almoçar', 'almocar', 'lugar para comer', 'onde comer'];
        return restaurantKeywords.some(kw => text.includes(kw));
    }

    extractCity(text) {
        const patterns = [
            /(?:clima|tempo|temperatura|previs[ãa]o)(?:\s+(?:de|em|para|em\s+))?\s+([A-Za-zÀ-ÖØ-öø-ÿ\s]+?)(?:\?|$|\s+(?:hoje|amanh[ãa]|agora))/i,
            /(?:em|de|para)\s+([A-Za-zÀ-ÖØ-öø-ÿ\s]+?)(?:\?|$|\s+(?:hoje|amanh[ãa]|agora|est[áa]|t[áa]))/i,
            /([A-Za-zÀ-ÖØ-öø-ÿ\s]+?)\s+(?:clima|tempo|temperatura)/i
        ];

        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match) {
                return match[1].trim().replace(/\?/g, '');
            }
        }

        // Cidades comuns no Brasil
        const commonCities = ['São Paulo', 'Rio de Janeiro', 'Brasília', 'Salvador', 'Fortaleza',
            'Belo Horizonte', 'Manaus', 'Curitiba', 'Recife', 'Porto Alegre', 'Belém', 'Goiânia',
            'Guarulhos', 'Campinas', 'São Luís', 'São Gonçalo', 'Maceió', 'Duque de Caxias',
            'Natal', 'Campo Grande', 'Teresina', 'São Bernardo do Campo', 'Nova Iguaçu',
            'João Pessoa', 'Santo André', 'Osasco', 'Jaboatão dos Guararapes', 'Ribeirão Preto',
            'Uberlândia', 'Sorocaba', 'Contagem', 'Aracaju', 'Feira de Santana', 'Cuiabá',
            'Joinville', 'Aparecida de Goiânia', 'Londrina', 'Juiz de Fora', 'Ananindeua',
            'Niterói', 'Porto Velho', 'Campos dos Goytacazes', 'Belford Roxo', 'Serra',
            'Caxias do Sul', 'Vila Velha', 'Florianópolis', 'São João de Meriti', 'Mauá',
            'Macapá', 'São José do Rio Preto', 'Santos', 'Mogi das Cruzes', 'Betim',
            'Diadema', 'Campina Grande', 'Jundiaí', 'Olinda', 'Carapicuíba', 'Piracicaba',
            'Montes Claros', 'Maringá', 'Anápolis', 'Bauru', 'Petrolina', 'Cariacica',
            'Rio Branco', 'Vitória', 'Canoas', 'Itaquaquecetuba', 'Caruaru', 'Vitória da Conquista',
            'Pelotas', 'Caucaia', 'Santa Maria', 'Cascavel', 'São José dos Pinhais',
            'Guarujá', 'Praia Grande', 'Taubaté', 'Petrópolis', 'Limeira', 'Suzano',
            'Sumaré', 'Marília', 'Taboão da Serra', 'São Carlos', 'Governador Valadares',
            'Volta Redonda', 'Palmas', 'Gravataí', 'Foz do Iguaçu', 'Barueri', 'Ipatinga'];

        for (const city of commonCities) {
            if (text.toLowerCase().includes(city.toLowerCase())) {
                return city;
            }
        }

        return null;
    }

    extractLocation(text) {
        const patterns = [
            /(?:em|de|para|no|na)\s+([A-Za-zÀ-ÖØ-öø-ÿ\s]+?)(?:\?|$|\s+(?:com|que|para))/i,
            /([A-Za-zÀ-ÖØ-öø-ÿ\s]+?)\s+(?:restaurante|restaurantes)/i
        ];

        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match) {
                return match[1].trim().replace(/\?/g, '');
            }
        }

        const commonCities = ['São Paulo', 'Rio de Janeiro', 'Brasília', 'Salvador', 'Fortaleza',
            'Belo Horizonte', 'Curitiba', 'Recife', 'Porto Alegre'];

        for (const city of commonCities) {
            if (text.toLowerCase().includes(city.toLowerCase())) {
                return city;
            }
        }

        return null;
    }

    extractCuisine(text) {
        const cuisines = {
            'italiano': 'italian',
            'italiana': 'italian',
            'japonês': 'japanese',
            'japones': 'japanese',
            'japonesa': 'japanese',
            'chinês': 'chinese',
            'chines': 'chinese',
            'chinesa': 'chinese',
            'mexicano': 'mexican',
            'mexicana': 'mexican',
            'brasileiro': 'brazilian',
            'brasileira': 'brazilian',
            'francês': 'french',
            'frances': 'french',
            'francesa': 'french',
            'indiano': 'indian',
            'indiana': 'indian',
            'árabe': 'middle_eastern',
            'arabe': 'middle_eastern',
            'pizza': 'pizza',
            'hambúrguer': 'hamburger',
            'hamburguer': 'hamburger',
            'burger': 'hamburger',
            'sushi': 'japanese',
            'churrasco': 'steakhouse',
            'steakhouse': 'steakhouse',
            'café': 'cafe',
            'cafe': 'cafe',
            'padaria': 'bakery',
            'doce': 'bakery',
            'sobremesa': 'bakery',
            'vegetariano': 'vegetarian',
            'vegetariana': 'vegetarian',
            'vegano': 'vegan',
            'vegana': 'vegan',
            'marisco': 'seafood',
            'frutos do mar': 'seafood',
            'peixe': 'seafood'
        };

        for (const [pt, en] of Object.entries(cuisines)) {
            if (text.toLowerCase().includes(pt)) {
                return en;
            }
        }
        return null;
    }

    // ==================== APIs ====================

    async getWeather(city) {
        if (!CONFIG.OPENWEATHER_API_KEY) {
            return this.createErrorMessage(
                'Chave da API OpenWeatherMap não configurada. ' +
                'Por favor, adicione sua chave no arquivo config.js para obter informações de clima.'
            );
        }

        try {
            const url = `${CONFIG.OPENWEATHER_BASE_URL}/weather?q=${encodeURIComponent(city)}&appid=${CONFIG.OPENWEATHER_API_KEY}&units=metric&lang=pt`;
            const response = await fetch(url);
            const data = await response.json();

            if (data.cod !== 200) {
                return this.createErrorMessage(`Não foi possível encontrar o clima para "${city}". Verifique o nome da cidade.`);
            }

            return this.createWeatherCard(data);
        } catch (error) {
            return this.createErrorMessage('Erro ao buscar informações de clima. Tente novamente mais tarde.');
        }
    }

    createWeatherCard(data) {
        const icon = data.weather[0].icon;
        const iconUrl = `https://openweathermap.org/img/wn/${icon}@2x.png`;

        return `
            <div class="weather-card">
                <h3><i class="fas fa-map-marker-alt"></i> ${data.name}, ${data.sys.country}</h3>
                <div class="weather-main">
                    <img src="${iconUrl}" alt="${data.weather[0].description}" style="width:60px;height:60px;">
                    <div>
                        <div class="weather-temp">${Math.round(data.main.temp)}°C</div>
                        <div class="weather-desc">${data.weather[0].description}</div>
                    </div>
                </div>
                <div class="weather-details">
                    <div class="weather-detail">
                        <i class="fas fa-temperature-high"></i>
                        <span>Máx: ${Math.round(data.main.temp_max)}°C</span>
                    </div>
                    <div class="weather-detail">
                        <i class="fas fa-temperature-low"></i>
                        <span>Mín: ${Math.round(data.main.temp_min)}°C</span>
                    </div>
                    <div class="weather-detail">
                        <i class="fas fa-tint"></i>
                        <span>Umidade: ${data.main.humidity}%</span>
                    </div>
                    <div class="weather-detail">
                        <i class="fas fa-wind"></i>
                        <span>Vento: ${data.wind.speed} m/s</span>
                    </div>
                    <div class="weather-detail">
                        <i class="fas fa-compress-arrows-alt"></i>
                        <span>Pressão: ${data.main.pressure} hPa</span>
                    </div>
                    <div class="weather-detail">
                        <i class="fas fa-eye"></i>
                        <span>Visibilidade: ${(data.visibility / 1000).toFixed(1)} km</span>
                    </div>
                </div>
            </div>
        `;
    }

    async getRestaurants(location, cuisine = null) {
        if (!CONFIG.GOOGLE_PLACES_API_KEY) {
            return this.createErrorMessage(
                'Chave da API Google Places não configurada. ' +
                'Por favor, adicione sua chave no arquivo config.js para buscar restaurantes.'
            );
        }

        try {
            // Primeiro, geocodificar a localização
            const geocodeUrl = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(location)}&key=${CONFIG.GOOGLE_PLACES_API_KEY}`;
            const geocodeResponse = await fetch(geocodeUrl);
            const geocodeData = await geocodeResponse.json();

            if (geocodeData.status !== 'OK' || !geocodeData.results[0]) {
                return this.createErrorMessage(`Não foi possível encontrar a localização "${location}".`);
            }

            const { lat, lng } = geocodeData.results[0].geometry.location;

            // Buscar restaurantes
            let placesUrl = `${CONFIG.GOOGLE_PLACES_BASE_URL}/nearbysearch/json?location=${lat},${lng}&radius=5000&type=restaurant&key=${CONFIG.GOOGLE_PLACES_API_KEY}&language=pt-BR`;
            if (cuisine) {
                placesUrl += `&keyword=${encodeURIComponent(cuisine)}`;
            }

            const placesResponse = await fetch(placesUrl);
            const placesData = await placesResponse.json();

            if (placesData.status !== 'OK' || !placesData.results || placesData.results.length === 0) {
                return this.createErrorMessage(`Nenhum restaurante encontrado em ${location}.`);
            }

            return this.createRestaurantsList(placesData.results.slice(0, 5), location);
        } catch (error) {
            return this.createErrorMessage('Erro ao buscar restaurantes. Tente novamente mais tarde.');
        }
    }

    createRestaurantsList(restaurants, location) {
        const cards = restaurants.map(r => {
            const rating = r.rating ? `${r.rating} <i class="fas fa-star rating"></i>` : 'Sem avaliação';
            const priceLevel = r.price_level ? '💰'.repeat(r.price_level) : 'Preço não informado';
            const address = r.vicinity || 'Endereço não disponível';
            const openStatus = r.opening_hours ?
                (r.opening_hours.open_now ? '<span style="color:#10a37f;"><i class="fas fa-door-open"></i> Aberto agora</span>' : '<span style="color:#dc2626;"><i class="fas fa-door-closed"></i> Fechado</span>') :
                '';

            return `
                <div class="restaurant-card">
                    <h4>${r.name}</h4>
                    <div class="restaurant-info">
                        <span><i class="fas fa-map-marker-alt"></i> ${address}</span>
                        <span><i class="fas fa-star"></i> ${rating}</span>
                        <span><i class="fas fa-dollar-sign"></i> ${priceLevel}</span>
                        ${openStatus ? `<span>${openStatus}</span>` : ''}
                    </div>
                </div>
            `;
        }).join('');

        return `
            <p><strong>Restaurantes encontrados em ${location}:</strong></p>
            <div class="restaurants-list">
                ${cards}
            </div>
        `;
    }

    async getOpenAIResponse(text) {
        if (!CONFIG.OPENAI_API_KEY) {
            return this.createErrorMessage(
                'Chave da API OpenAI não configurada. ' +
                'Por favor, adicione sua chave no arquivo config.js para usar o assistente com GPT.'
            );
        }

        try {
            const messages = [
                {
                    role: 'system',
                    content: 'Você é um assistente virtual inteligente e prestativo. Responda sempre em português do Brasil de forma clara, amigável e útil. Você pode ajudar com diversos assuntos, incluindo clima, restaurantes, produtividade, tecnologia e muito mais.'
                }
            ];

            // Adicionar contexto do chat atual
            const chat = this.chats.find(c => c.id === this.currentChatId);
            if (chat) {
                chat.messages.forEach(msg => {
                    const isHtml = msg.content.includes('<');
                    const cleanContent = isHtml ? this.stripHtml(msg.content) : msg.content;
                    messages.push({
                        role: msg.role,
                        content: cleanContent
                    });
                });
            }

            messages.push({ role: 'user', content: text });

            const response = await fetch(`${CONFIG.OPENAI_BASE_URL}/chat/completions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${CONFIG.OPENAI_API_KEY}`
                },
                body: JSON.stringify({
                    model: CONFIG.OPENAI_MODEL,
                    messages: messages,
                    max_tokens: CONFIG.MAX_TOKENS,
                    temperature: CONFIG.TEMPERATURE
                })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error?.message || 'Erro na API OpenAI');
            }

            const data = await response.json();
            const content = data.choices[0].message.content;

            // Converter markdown simples para HTML
            return this.markdownToHtml(content);
        } catch (error) {
            return this.createErrorMessage('Erro ao comunicar com a OpenAI: ' + error.message);
        }
    }

    // ==================== UTILITÁRIOS ====================

    markdownToHtml(text) {
        let html = this.escapeHtml(text);

        // Negrito
        html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/__(.+?)__/g, '<strong>$1</strong>');

        // Itálico
        html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
        html = html.replace(/_(.+?)_/g, '<em>$1</em>');

        // Código inline
        html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

        // Bloco de código
        html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');

        // Listas
        html = html.replace(/^(\s*)[-*]\s+(.+)$/gm, (match, indent, item) => {
            return `<li>${item}</li>`;
        });

        // Parágrafos
        const lines = html.split('\n');
        let result = '';
        let inList = false;

        for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('<li>')) {
                if (!inList) {
                    result += '<ul>';
                    inList = true;
                }
                result += trimmed;
            } else {
                if (inList) {
                    result += '</ul>';
                    inList = false;
                }
                if (trimmed) {
                    result += `<p>${trimmed}</p>`;
                }
            }
        }
        if (inList) result += '</ul>';

        return result;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    stripHtml(html) {
        const tmp = document.createElement('div');
        tmp.innerHTML = html;
        return tmp.textContent || tmp.innerText || '';
    }

    createErrorMessage(message) {
        return `<div class="error-message"><i class="fas fa-exclamation-triangle"></i> ${this.escapeHtml(message)}</div>`;
    }

    // ==================== PERSISTÊNCIA ====================

    saveChats() {
        localStorage.setItem('virtualAssistantChats', JSON.stringify(this.chats));
    }

    loadChats() {
        try {
            const saved = localStorage.getItem('virtualAssistantChats');
            return saved ? JSON.parse(saved) : [];
        } catch {
            return [];
        }
    }
}

// Inicializar aplicação
const app = new VirtualAssistant();

// Inicializar sistema de voz quando DOM estiver pronto
document.addEventListener('DOMContentLoaded', () => {
    // Verificar suporte a Speech API
    if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
        window.voiceSystem = new VoiceSystem(app);
        console.log('🎤 Sistema de voz JARVIS inicializado');
        console.log('Diga "Jarvis", "Assistente", "Computador" ou "Ei assistente" para ativar');
    } else {
        console.warn('⚠️ Seu navegador não suporta reconhecimento de voz');
        alert('Seu navegador não suporta reconhecimento de voz. Use Chrome ou Edge para a experiência completa.');
    }
    
    // Verificar suporte a Speech Synthesis
    if ('speechSynthesis' in window) {
        console.log('🔊 Síntese de voz disponível');
    } else {
        console.warn('⚠️ Síntese de voz não disponível');
    }
});
