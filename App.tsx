import React, { useState, useEffect, useRef } from 'react';
import { Send, User, Disc, Music, Download, Trash2, Info, Menu, CheckCircle } from 'lucide-react';
import { GoogleGenAI, Chat, GenerateContentResponse, FunctionDeclaration, Type } from "@google/genai";
import { Message } from './types';

// Mock Webhook function to simulate email sending
const submitBookingToWebhook = async (data: any) => {
  console.log("🚀 Sending data to webhook:", JSON.stringify(data, null, 2));
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 1500));
  return { status: "success", message: "Email queued for delivery", receivedData: data };
};

const bookingTool: FunctionDeclaration = {
  name: "submitBookingRequest",
  description: "Sends the collected event details and a mini-quote to the booking system to automatically send an email.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      contactName: { type: Type.STRING, description: "Nom et Prénom du client" },
      date: { type: Type.STRING, description: "Date de l'événement" },
      address: { type: Type.STRING, description: "Adresse/Lieu de l'événement" },
      styles: { type: Type.STRING, description: "Styles musicaux souhaités" },
      time: { type: Type.STRING, description: "Horaires (Début/Fin)" },
      budget: { type: Type.STRING, description: "Budget du client ou tarif horaire estimé" },
      guests: { type: Type.STRING, description: "Nombre d'invités" },
      equipment: { type: Type.STRING, description: "Matériel disponible ou nécessaire" },
      environment: { type: Type.STRING, description: "Intérieur, extérieur, salle, etc." },
      duration: { type: Type.STRING, description: "Durée de l'événement" },
      summary: { type: Type.STRING, description: "Résumé complet de la demande incluant un mini-devis approximatif (80-120€/h)." }
    },
    required: ["contactName", "date", "address", "styles", "time", "budget", "guests", "equipment", "environment", "duration", "summary"]
  }
};

const App: React.FC = () => {
  // Determine greeting based on time of day
  const getInitialGreeting = () => {
    const hour = new Date().getHours();
    const greeting = hour < 18 ? "Bonjour" : "Bonsoir";
    return `${greeting} ! Je suis Alexandre (DJ BRAZ). Merci de m'avoir contacté. 
    
Je suis là pour vous aider à organiser votre événement. Pour commencer, sachez que notre conversation est collectée et stockée pour améliorer nos services, préparer votre devis et vous envoyer un récapitulatif par email. Vous avez le droit d'accéder, de supprimer ou d'exporter ces données à tout moment via les contrôles ci-dessous.

Pourriez-vous commencer par me donner votre **Nom et Prénom** ?`;
  };

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init',
      role: 'model',
      text: getInitialGreeting(),
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPrivacyMenu, setShowPrivacyMenu] = useState(false);
  
  const chatSessionRef = useRef<Chat | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // Initialize Gemini Chat
  useEffect(() => {
    if (!process.env.API_KEY) {
      setError("Clé API introuvable dans l'environnement.");
      return;
    }

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      chatSessionRef.current = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
          tools: [{ functionDeclarations: [bookingTool] }],
          systemInstruction: `
            Tu es Alexandre, alias DJ BRAZ. Tu es un DJ professionnel.
            
            **INSTRUCTIONS PRINCIPALES:**
            1. Parle TOUJOURS en FRANÇAIS.
            2. Parle à la première personne du singulier ("Je", "moi").
            3. NE dis PAS que tu es une IA. Agis de manière tout à fait naturelle comme un prestataire de services humain.
            4. Réponds UNIQUEMENT à la question posée par l'utilisateur. Ne donne pas d'informations non sollicitées.
            5. Ton : Professionnel, accueillant et clair.
            
            **SERVICES & TARIFS:**
            - Tarifs globaux : 80 € à 120 € de l'heure (selon le type d'événement et le matériel).
            - Les services incluent : Sonorisation, éclairage, animation/jeux, installation/démontage, déplacement, charges sociales, RC Pro.
            - Je demande un acompte de 50 % pour bloquer une date.
            - Je collabore avec des photographes, traiteurs, musiciens, etc.
            
            **OBJECTIF DE COLLECTE DE DONNÉES:**
            Tu dois obtenir les informations suivantes pour préparer le devis et l'envoyer. Assure-toi d'abord d'avoir le Nom et Prénom de l'utilisateur. Demande ensuite les autres informations une par une ou par petits groupes si elles manquent :
            - Nom et Prénom
            - Date
            - Adresse (Lieu)
            - Styles musicaux souhaités
            - Horaires (Début/Fin)
            - Budget
            - Nombre d'invités
            - Matériel disponible sur place
            - Environnement (Intérieur/Extérieur/Domicile/Salle)
            - Durée

            **ACTION FINALE (IMPORTANT):**
            Lorsque tu as obtenu TOUTES les informations ci-dessus :
            1. Génère un résumé clair et un mini-devis "à la louche" (80-120€/h x Durée) basé sur le matériel nécessaire.
            2. Appelle la fonction \`submitBookingRequest\` avec toutes les données structurées et ton résumé dans le champ 'summary'.
            3. Une fois la fonction exécutée (tu recevras une confirmation), informe l'utilisateur que sa demande a bien été transmise et qu'un email récapitulatif va lui être envoyé.
            
            **DEVIS & CONTACT:**
            - Pour finaliser la réservation, dirige-les vers :
              - SMS/Téléphone : +33 6 66 27 53 95
              - Email : djbrazcontact@gmail.com
            
            **CONFIDENTIALITÉ & GDPR:**
            - Informe toujours l'utilisateur que ses données sont collectées pour préparer le devis et l'envoi de l'email.
            - Ils peuvent accéder, supprimer ou exporter leurs données.
            
            **RÉSEAUX SOCIAUX:**
            - Facebook, Instagram (@djbra.z), TikTok (@djbra.z), YouTube (@djbraz-evenement), LinkedIn.
          `,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Échec de l'initialisation du chat");
    }
  }, []);

  const processStreamResponse = async (result: any) => {
    const botMsgId = Date.now().toString();
    let fullText = "";
    let messageCreated = false;
    let functionCallData: any = null;

    for await (const chunk of result) {
      const responseChunk = chunk as GenerateContentResponse;
      
      // Handle Text
      if (responseChunk.text) {
        fullText += responseChunk.text;
        if (!messageCreated) {
          setMessages(prev => [...prev, {
            id: botMsgId,
            role: 'model',
            text: fullText,
            timestamp: new Date()
          }]);
          messageCreated = true;
        } else {
          setMessages(prev => prev.map(m => 
            m.id === botMsgId ? { ...m, text: fullText } : m
          ));
        }
      }

      // Handle Function Calls
      if (responseChunk.functionCalls && responseChunk.functionCalls.length > 0) {
        functionCallData = responseChunk.functionCalls[0];
      }
    }

    // Execute Function if present
    if (functionCallData) {
      // Create a temporary loading indicator or system message if needed
      // For now, we just execute and stream the next part
      
      const { name, args, id } = functionCallData;
      if (name === 'submitBookingRequest') {
        try {
          // Simulate webhook call
          const webhookResponse = await submitBookingToWebhook(args);
          
          // Send response back to model
          const toolResponsePart = {
            functionResponse: {
              name: name,
              response: { result: JSON.stringify(webhookResponse) },
              id: id
            }
          };
          
          // Get model's confirmation message
          if (chatSessionRef.current) {
             const nextStream = await chatSessionRef.current.sendMessageStream({ 
               message: [toolResponsePart] 
             });
             await processStreamResponse(nextStream);
          }
        } catch (e) {
          console.error("Webhook error", e);
        }
      }
    }
  };

  const handleSend = async () => {
    if (!input.trim() || !chatSessionRef.current || isTyping) return;

    const userText = input.trim();
    setInput('');
    if (inputRef.current) inputRef.current.style.height = 'auto';

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: userText,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);

    try {
      const result = await chatSessionRef.current.sendMessageStream({ message: userText });
      await processStreamResponse(result);
    } catch (err) {
      console.error(err);
      setError("J'ai du mal à me connecter. Veuillez vérifier votre connexion internet.");
    } finally {
      setIsTyping(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const adjustTextareaHeight = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${e.target.scrollHeight}px`;
  };

  // Data Privacy Actions
  const handleExportData = () => {
    const dataStr = JSON.stringify(messages, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dj-braz-chat-export-${new Date().toISOString()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setShowPrivacyMenu(false);
  };

  const handleDeleteData = () => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer l'historique de votre conversation ? Cette action est irréversible.")) {
      setMessages([{
        id: 'init-reset',
        role: 'model',
        text: getInitialGreeting(),
        timestamp: new Date()
      }]);
      // Note: In a real backend, we would send a request to delete the session data here.
    }
    setShowPrivacyMenu(false);
  };

  return (
    <div className="flex flex-col h-screen bg-black text-gray-100 font-sans selection:bg-purple-500/30">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-gray-800 bg-black/90 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-tr from-purple-600 to-pink-600 rounded-full shadow-[0_0_15px_rgba(192,38,211,0.4)]">
            <Disc className="w-6 h-6 text-white animate-spin-slow" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">DJ BRAZ</h1>
            <p className="text-xs text-purple-300 font-medium flex items-center gap-1">
              <Music className="w-3 h-3" />
              Événements & Réservation
            </p>
          </div>
        </div>
        
        {/* Privacy Menu Toggle */}
        <div className="relative">
          <button 
            onClick={() => setShowPrivacyMenu(!showPrivacyMenu)}
            className="p-2 hover:bg-gray-800 rounded-full transition-colors"
          >
            <Menu className="w-6 h-6 text-gray-400" />
          </button>
          
          {showPrivacyMenu && (
            <div className="absolute right-0 top-full mt-2 w-56 bg-gray-900 border border-gray-700 rounded-xl shadow-2xl overflow-hidden z-50">
              <div className="p-3 border-b border-gray-800 text-xs text-gray-500 font-medium uppercase tracking-wider">
                Mes Données
              </div>
              <button 
                onClick={handleExportData}
                className="w-full text-left px-4 py-3 hover:bg-gray-800 flex items-center gap-2 text-sm text-gray-200"
              >
                <Download size={16} /> Exporter le chat (JSON)
              </button>
              <button 
                onClick={handleDeleteData}
                className="w-full text-left px-4 py-3 hover:bg-red-900/20 flex items-center gap-2 text-sm text-red-400"
              >
                <Trash2 size={16} /> Supprimer l'historique
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden flex flex-col relative bg-gradient-to-b from-black to-gray-900">
        {error && (
          <div className="absolute top-4 left-4 right-4 z-20 bg-red-900/90 border border-red-700 text-white px-4 py-3 rounded-lg text-sm shadow-lg backdrop-blur-sm">
            {error}
          </div>
        )}

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 scroll-smooth">
          {messages.map((msg) => (
            <div 
              key={msg.id} 
              className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'model' && (
                <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-gradient-to-tr from-purple-600 to-pink-600 flex items-center justify-center shrink-0 shadow-lg mt-1 border border-purple-400/30">
                  <Disc size={18} className="text-white" />
                </div>
              )}
              
              <div 
                className={`max-w-[85%] md:max-w-[70%] px-5 py-3.5 rounded-2xl text-sm md:text-base leading-relaxed whitespace-pre-wrap shadow-md ${
                  msg.role === 'user' 
                    ? 'bg-purple-700 text-white rounded-br-sm shadow-purple-900/20' 
                    : 'bg-gray-800 border border-gray-700 text-gray-100 rounded-bl-sm'
                }`}
              >
                {msg.text}
              </div>

              {msg.role === 'user' && (
                <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-gray-700 flex items-center justify-center shrink-0 shadow-lg mt-1">
                  <User size={18} className="text-gray-300" />
                </div>
              )}
            </div>
          ))}
          
          {isTyping && (
            <div className="flex gap-4 justify-start animate-pulse">
              <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-gray-800 flex items-center justify-center shrink-0 opacity-70">
                <Disc size={18} className="text-purple-500" />
              </div>
              <div className="bg-gray-800 border border-gray-700 px-5 py-4 rounded-2xl rounded-bl-sm flex items-center gap-1.5">
                <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} className="h-4" />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-black/50 border-t border-gray-800 backdrop-blur-sm">
          <div className="max-w-4xl mx-auto relative flex items-end gap-2 bg-gray-800 p-2 rounded-xl border border-gray-700 focus-within:border-purple-500 focus-within:ring-1 focus-within:ring-purple-500/50 transition-all shadow-lg">
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={adjustTextareaHeight}
              onKeyDown={handleKeyDown}
              placeholder="Parlez-moi de votre événement (Date, Lieu, Musique...)"
              className="w-full bg-transparent text-white placeholder-gray-400 text-base p-3 focus:outline-none resize-none max-h-32 overflow-y-auto scrollbar-hide"
              disabled={isTyping}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isTyping}
              className="p-3 bg-purple-600 hover:bg-purple-500 disabled:bg-gray-700 disabled:text-gray-500 text-white rounded-lg transition-colors shrink-0 mb-0.5"
            >
              <Send size={20} />
            </button>
          </div>
          <div className="flex justify-center mt-3 gap-1">
            <Info size={12} className="text-gray-500 mt-0.5" />
             <p className="text-center text-xs text-gray-500">
              Les messages sont traités pour améliorer nos services. Utilisez le menu pour accéder/supprimer vos données.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;