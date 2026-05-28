# J.A.R.V.I.S. - Assistente Virtual por Voz

Um assistente virtual completo e inteligente **estilo JARVIS** do Iron Man. Construido com HTML, CSS e JavaScript puro, com **reconhecimento e sintese de voz** para interacao totalmente por comando de voz. Agora com **integracao WhatsApp** via Evolution API!

## Funcionalidades

- **Chat Inteligente**: Conversacao natural com GPT-3.5-turbo da OpenAI
- **Previsao do Tempo**: Informacoes de clima em tempo real para qualquer cidade
- **Busca de Restaurantes**: Encontre restaurantes por localizacao e tipo de culinaria
- **Integracao WhatsApp**: Envie mensagens, alertas e lembretes via WhatsApp usando Evolution API
- **Interface Responsiva**: Design moderno que funciona em desktop e mobile
- **Multiplos Chats**: Gerencie varias conversas simultaneamente
- **Persistencia Local**: Historico de chats salvo no navegador
- **Respostas em Portugues**: Todas as interacoes em portugues do Brasil

## Estrutura de Arquivos

```
.
├── index.html       # Interface com tema futurista JARVIS + painel WhatsApp
├── style.css        # Estilos HUD, animacoes e tema escuro
├── app.js           # Logica principal + integracao com voz
├── voice.js         # Sistema de reconhecimento e sintese de voz
├── whatsapp.js      # Integracao WhatsApp via Evolution API
├── config.js        # Configuracoes de API
└── README.md        # Este arquivo
```

## Configuracao

1. Abra o arquivo `config.js`
2. Preencha suas chaves de API:

```javascript
const CONFIG = {
    OPENAI_API_KEY: 'sua-chave-openai',
    OPENWEATHER_API_KEY: 'sua-chave-openweather',
    GOOGLE_PLACES_API_KEY: 'sua-chave-google-places'
};
```

### Como obter as chaves de API

- **OpenAI**: [platform.openai.com](https://platform.openai.com/api-keys)
- **OpenWeatherMap**: [openweathermap.org/api](https://openweathermap.org/api)
- **Google Places**: [developers.google.com/maps/documentation/places/web-service](https://developers.google.com/maps/documentation/places/web-service)

## Integracao WhatsApp (Evolution API)

O JARVIS agora pode enviar mensagens via WhatsApp usando a **Evolution API v2**.

### Configuracao Rapida

1. Clique no icone do **WhatsApp** (canto superior direito da interface JARVIS)
2. Preencha os campos:
   - **URL da Evolution API**: URL do seu servidor Evolution (ex: `https://sua-api.com`)
   - **API Key**: Sua chave de API do Evolution
   - **Nome da Instancia**: Nome da instancia (padrao: `jarvis`)
   - **Numero Padrao**: Numero de telefone para envio (formato: `5511999999999`)
3. Clique em **Salvar Configuracao**
4. Clique em **Conectar / QR Code** e escaneie o QR Code com seu WhatsApp

### Como obter a Evolution API

- **Oficial**: [doc.evolution-api.com](https://doc.evolution-api.com/v2/pt/get-started/introduction)
- **Docker (self-hosted)**: Rode localmente com Docker Compose
- **Nuvem**: Use servicos hospedados como [evolution-api.com](https://evolution-api.com)

### Funcoes do WhatsApp (`whatsapp.js`)

```javascript
// Conectar / obter QR Code
await whatsapp.connect();

// Verificar status
await whatsapp.checkStatus();

// Enviar mensagem de texto
await whatsapp.sendText('5511999999999', 'Ola do JARVIS!');

// Enviar alerta de clima
await whatsapp.sendWeatherAlert('Sao Paulo', {
    temp: '28',
    description: 'ensolarado',
    feels_like: '30',
    humidity: '65'
});

// Enviar lembrete
await whatsapp.sendReminder('Reuniao', 'As 15h com a equipe');

// Enviar notificacao generica
await whatsapp.sendNotification('Alerta', 'Mensagem importante');

// Agendar lembrete (delay em ms)
await whatsapp.scheduleReminder(60000, 'Beber agua', 'Hidratacao');

// Desconectar
await whatsapp.disconnect();
```

### Exemplos de Uso no Painel

O painel de configuracao WhatsApp inclui exemplos praticos:

| Exemplo | Descricao |
|---------|-----------|
| **Alerta de Clima** | Busca o clima de uma cidade e envia via WhatsApp |
| **Enviar Lembrete** | Cria e envia um lembrete instantaneo |
| **Mensagem Personalizada** | Envia mensagem customizada para qualquer numero |
| **Lembrete Agendado** | Agenda um lembrete para daqui 10 segundos |

### Uso Programatico

```javascript
// Configurar
whatsapp.setConfig('https://sua-api.com', 'sua-api-key', 'jarvis');
whatsapp.setDefaultRecipient('5511999999999');

// Verificar status
const status = await whatsapp.checkStatus();
console.log('Conectado:', status.connected);

// Enviar mensagem
await whatsapp.sendToDefault('Ola! JARVIS online.');
```

## Como Usar

### Modo Voz (Recomendado)
1. Configure suas chaves de API no `config.js`
2. Abra o arquivo `index.html` em **Google Chrome** ou **Microsoft Edge**
3. Permita acesso ao microfone quando solicitado
4. Diga **"Jarvis"** ou **"Assistente"** para ativar o modo de voz
5. Fale seu comando naturalmente!
6. Diga **"Obrigado"**, **"Tchau"** ou **"Desligar"** para encerrar

### Modo Texto
- Digite suas perguntas normalmente no campo de mensagem
- Pressione Enter para enviar

### Comandos de Voz Exemplos

| Comando | O que faz |
|---------|-----------|
| **"Jarvis, qual o clima em Sao Paulo?"** | Informa a previsao do tempo |
| **"Que horas sao?"** | Diz a hora atual |
| **"Que dia e hoje?"** | Informa a data completa |
| **"Restaurantes italianos no Rio"** | Busca restaurantes proximos |
| **"Explique inteligencia artificial"** | Resposta educativa do GPT |
| **"Tchau"** | Encerra modo de voz |

### Wake Words (Palavras de Ativacao)
Diga qualquer uma dessas para ativar o assistente:
- **"Jarvis"** (padrao)
- **"Assistente"**
- **"Computador"**
- **"Ei assistente"

## Recursos Visuais JARVIS

- **Interface Futurista/HUD**: Design cyberpunk escuro com efeitos de neon
- **Aneis Pulsantes**: Animacoes circulares estilo JARVIS
- **Scanner Line**: Efeito de varredura HUD
- **Visualizador de Ondas**: Animacao de audio durante reconhecimento de voz
- **Efeito Glow**: Cyan/azul em elementos interativos
- **Grade Digital**: Background com padrao tecnologico
- **Cards de Clima**: Com gradientes e icones animados
- **Cards de Restaurantes**: Com avaliacoes e status de abertura
- **Painel WhatsApp**: Slide-in panel com tema futurista

## Compatibilidade

### Reconhecimento de Voz
**Requer navegador com suporte a Web Speech API:**
- Google Chrome (recomendado)
- Microsoft Edge (recomendado)
- Mozilla Firefox (pode nao funcionar em todas as versoes)
- Safari (suporte limitado)

### Modo Texto
Funciona em todos os navegadores modernos:
- Google Chrome
- Mozilla Firefox
- Microsoft Edge
- Safari

## Notas Importantes

### Sistema de Voz
- **Primeira vez**: O navegador pedira permissao para usar o microfone - clique em "Permitir"
- **Privacidade**: Seus comandos de voz sao processados localmente pelo navegador (nao enviados para servidores)
- **Precisao**: Fale claramente em portugues para melhor reconhecimento
- **Microfone**: Use um microfone de boa qualidade para melhor experiencia

### Integracao WhatsApp
- **Evolution API**: Requer um servidor Evolution API rodando (local ou na nuvem)
- **QR Code**: E necessario escanear o QR Code uma vez para conectar
- **Persistencia**: Configuracoes sao salvas no localStorage do navegador
- **Numero**: Use formato internacional (ex: `5511999999999`)
- **Seguranca**: A API Key nunca e exposta na interface (mascarada)

### Dicas Gerais
- Mantenha o navegador ativo para o modo de voz funcionar corretamente
- Se o reconhecimento falhar, tente clicar no botao do microfone manualmente
- Use frases curtas e diretas para melhor precisao
- O aplicativo requer conexao com a internet para funcionar
- As chaves de API sao armazenadas localmente no navegador (localStorage)
- Para uso em producao, considere implementar um backend para proteger suas chaves de API

## Proximas Funcionalidades

- [x] Integracao com WhatsApp (Evolution API)
- [ ] Controle de dispositivos IoT
- [x] Lembretes e alarmes por voz / WhatsApp
- [ ] Integracao com calendario
- [ ] Reconhecimento de voz offline
- [ ] Comandos personalizaveis

## Licenca

Projeto livre para uso pessoal e educacional.
