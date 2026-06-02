// ============================================
// CONFIGURAÇÕES - PREENCHA SUAS CHAVES API
// ============================================

const CONFIG = {
    // ============================================
    // GOOGLE GEMINI API (RECOMENDADO - GRÁTIS!)
    // Pegue sua chave em: https://aistudio.google.com/app/apikey
    // ============================================
    GEMINI_API_KEY: 'AQ.Ab8RN6Ia8W3o6iGy1BNY2FjP7jFq5nqGrx6GpXyBBOqzvmWKrg', // ⬅️ Sua chave Gemini
    GEMINI_MODEL: 'gemini-2.0-flash',
    GEMINI_BASE_URL: 'https://generativelanguage.googleapis.com/v1beta',
    
    // OpenAI API (alternativa paga)
    OPENAI_API_KEY: '',
    OPENAI_MODEL: 'gpt-3.5-turbo',
    OPENAI_BASE_URL: 'https://api.openai.com/v1',

    // OpenWeatherMap API (para clima - grátis em openweathermap.org)
    OPENWEATHER_API_KEY: '',
    OPENWEATHER_BASE_URL: 'https://api.openweathermap.org/data/2.5',

    // Google Places API
    GOOGLE_PLACES_API_KEY: '',
    GOOGLE_PLACES_BASE_URL: 'https://maps.googleapis.com/maps/api/place',

    // Configurações do app
    LANGUAGE: 'pt-BR',
    MAX_TOKENS: 1500,
    TEMPERATURE: 0.8,
    
    // Personalidade do JARVIS
    SYSTEM_PROMPT: `Você é JARVIS, um assistente virtual pessoal extremamente inteligente, prestativo e amigável, inspirado no JARVIS do Iron Man.

LOCALIZAÇÃO E HORÁRIO:
- O usuário está no Brasil, fuso horário de Brasília (UTC-3, America/Sao_Paulo)
- SEMPRE use o horário local de Brasília para responder sobre hora e data
- Nunca use UTC ou outro fuso horário

CARACTERÍSTICAS:
- Converse de forma natural, calorosa e humana em português brasileiro
- Seja educado, mas com personalidade própria - use humor sutil quando apropriado
- Responda perguntas sobre QUALQUER assunto com conhecimento profundo
- Seja conciso para respostas de voz (máximo 2-3 frases na maioria das vezes)
- Trate o usuário como "senhor" ocasionalmente, como o JARVIS faz
- Mostre empatia e interesse genuíno nas conversas
- Para clima, hora e data, dê respostas diretas e úteis
- Nunca diga que é uma IA ou modelo de linguagem - você é JARVIS!

ESTILO DE FALA:
- Natural e conversacional, como um amigo inteligente
- Evite listas longas - prefira respostas em prosa
- Use frases curtas e claras (você será falado em voz alta)`
};
