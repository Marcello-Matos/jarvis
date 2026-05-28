// ============================================
// WHATSAPP INTEGRATION - Evolution API v2
// ============================================
// Documentacao: https://docs.evolution-api.com/v2/pt/get-started/introduction

class WhatsAppIntegration {
    constructor() {
        this.baseUrl = localStorage.getItem('evolution_base_url') || '';
        this.apiKey = localStorage.getItem('evolution_api_key') || '';
        this.instanceName = localStorage.getItem('evolution_instance') || 'jarvis';
        this.connected = false;
        this.qrCode = null;
        this.status = 'disconnected';
        this.phoneNumber = localStorage.getItem('whatsapp_phone') || '';
        this.defaultRecipient = localStorage.getItem('whatsapp_default_recipient') || '';
    }

    // ==================== CONFIGURACAO ====================

    setConfig(baseUrl, apiKey, instanceName = 'jarvis') {
        this.baseUrl = baseUrl.replace(/\/$/, '');
        this.apiKey = apiKey;
        this.instanceName = instanceName;
        localStorage.setItem('evolution_base_url', this.baseUrl);
        localStorage.setItem('evolution_api_key', this.apiKey);
        localStorage.setItem('evolution_instance', this.instanceName);
    }

    setPhoneNumber(phone) {
        this.phoneNumber = phone;
        localStorage.setItem('whatsapp_phone', phone);
    }

    setDefaultRecipient(phone) {
        this.defaultRecipient = phone;
        localStorage.setItem('whatsapp_default_recipient', phone);
    }

    hasConfig() {
        return Boolean(this.baseUrl && this.apiKey);
    }

    // ==================== CONEXAO / INSTANCE ====================

    async createInstance() {
        if (!this.hasConfig()) {
            throw new Error('Configuracao incompleta. Preencha URL e API Key.');
        }

        try {
            const response = await fetch(`${this.baseUrl}/instance/create`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': this.apiKey
                },
                body: JSON.stringify({
                    instanceName: this.instanceName,
                    token: this.apiKey,
                    qrcode: true,
                    number: this.phoneNumber || undefined
                })
            });

            const data = await response.json();

            if (!response.ok) {
                // Instance ja existe
                if (data.error?.includes('already exists') || response.status === 400) {
                    console.log('Instance ja existe, conectando...');
                    return { success: true, existing: true };
                }
                throw new Error(data.error || data.message || 'Erro ao criar instancia');
            }

            return { success: true, data };
        } catch (error) {
            console.error('Erro ao criar instancia:', error);
            throw error;
        }
    }

    async connect() {
        if (!this.hasConfig()) {
            return { success: false, error: 'Configuracao incompleta' };
        }

        try {
            // Criar instance se nao existir
            await this.createInstance();

            // Conectar (gerar QR code)
            const response = await fetch(`${this.baseUrl}/instance/connect/${this.instanceName}`, {
                method: 'GET',
                headers: {
                    'apikey': this.apiKey
                }
            });

            const data = await response.json();

            if (data.qrcode?.base64) {
                this.qrCode = data.qrcode.base64;
                this.status = 'awaiting_qr';
                return { success: true, qrcode: this.qrCode, status: this.status };
            }

            if (data.state === 'CONNECTED' || data.state === 'OPEN') {
                this.connected = true;
                this.status = 'connected';
                return { success: true, status: this.status };
            }

            return { success: true, status: data.state || 'unknown' };
        } catch (error) {
            this.status = 'error';
            return { success: false, error: error.message };
        }
    }

    async disconnect() {
        if (!this.hasConfig()) return { success: false };

        try {
            const response = await fetch(`${this.baseUrl}/instance/logout/${this.instanceName}`, {
                method: 'DELETE',
                headers: {
                    'apikey': this.apiKey
                }
            });

            this.connected = false;
            this.status = 'disconnected';
            this.qrCode = null;

            return { success: response.ok };
        } catch (error) {
            console.error('Erro ao desconectar:', error);
            return { success: false, error: error.message };
        }
    }

    // ==================== STATUS ====================

    async checkStatus() {
        if (!this.hasConfig()) {
            return { connected: false, status: 'no_config' };
        }

        try {
            const response = await fetch(`${this.baseUrl}/instance/connectionState/${this.instanceName}`, {
                method: 'GET',
                headers: {
                    'apikey': this.apiKey
                }
            });

            if (!response.ok) {
                this.connected = false;
                this.status = 'disconnected';
                return { connected: false, status: 'disconnected' };
            }

            const data = await response.json();
            const state = data.state || data.instance?.state || 'unknown';

            this.connected = (state === 'CONNECTED' || state === 'OPEN');
            this.status = this.connected ? 'connected' : state.toLowerCase();

            return {
                connected: this.connected,
                status: this.status,
                state: state,
                qrcode: this.qrCode
            };
        } catch (error) {
            this.connected = false;
            this.status = 'error';
            return { connected: false, status: 'error', error: error.message };
        }
    }

    // ==================== ENVIO DE MENSAGENS ====================

    formatPhone(phone) {
        // Remove tudo exceto numeros
        let cleaned = phone.replace(/\D/g, '');
        // Adiciona 55 se nao tiver
        if (cleaned.length === 11 || cleaned.length === 10) {
            cleaned = '55' + cleaned;
        }
        return cleaned;
    }

    async sendText(phone, message) {
        if (!this.hasConfig()) {
            throw new Error('Configuracao do Evolution API incompleta');
        }

        const formattedPhone = this.formatPhone(phone);

        try {
            const response = await fetch(`${this.baseUrl}/message/sendText/${this.instanceName}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': this.apiKey
                },
                body: JSON.stringify({
                    number: formattedPhone,
                    text: message,
                    delay: 1200
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || data.message || 'Erro ao enviar mensagem');
            }

            return { success: true, data };
        } catch (error) {
            console.error('Erro ao enviar mensagem:', error);
            throw error;
        }
    }

    async sendMessage(phone, message) {
        return this.sendText(phone, message);
    }

    async sendToDefault(message) {
        if (!this.defaultRecipient) {
            throw new Error('Numero padrao nao configurado');
        }
        return this.sendText(this.defaultRecipient, message);
    }

    // ==================== EXEMPLOS DE USO ====================

    // Envia alerta de clima para o numero configurado
    async sendWeatherAlert(city, weatherData) {
        const message = `*Alerta de Clima - JARVIS*

Cidade: ${city}
Temperatura: ${weatherData.temp}C
Condicao: ${weatherData.description}
Sensacao termica: ${weatherData.feels_like}C
Umidade: ${weatherData.humidity}%

Mensagem automatica do JARVIS.`;

        return this.sendToDefault(message);
    }

    // Envia lembrete para o numero configurado
    async sendReminder(title, description, time = null) {
        let message = `*Lembrete - JARVIS*

${title}`;
        if (description) {
            message += `\n\n${description}`;
        }
        if (time) {
            message += `\n\nHorario: ${time}`;
        }
        message += '\n\nMensagem automatica do JARVIS.';

        return this.sendToDefault(message);
    }

    // Envia notificacao generica
    async sendNotification(title, body, phone = null) {
        const message = `*${title}*

${body}

_JARVIS Assistant_`;
        const target = phone || this.defaultRecipient;
        if (!target) {
            throw new Error('Nenhum numero de destino configurado');
        }
        return this.sendText(target, message);
    }

    // Agenda um lembrete (executa apos delay em ms)
    scheduleReminder(delayMs, title, description) {
        return new Promise((resolve, reject) => {
            setTimeout(async () => {
                try {
                    const result = await this.sendReminder(title, description);
                    resolve(result);
                } catch (error) {
                    reject(error);
                }
            }, delayMs);
        });
    }

    // ==================== UTILITARIOS ====================

    getQRCode() {
        return this.qrCode;
    }

    isConnected() {
        return this.connected;
    }

    getStatus() {
        return this.status;
    }

    getConfig() {
        return {
            baseUrl: this.baseUrl,
            apiKey: this.apiKey ? '***' : '',
            instanceName: this.instanceName,
            phoneNumber: this.phoneNumber,
            defaultRecipient: this.defaultRecipient
        };
    }
}

// Instancia global
const whatsapp = new WhatsAppIntegration();

// Expor para uso global
window.WhatsAppIntegration = WhatsAppIntegration;
window.whatsapp = whatsapp;
