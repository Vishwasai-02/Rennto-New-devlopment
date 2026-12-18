import { useState, useMemo } from 'react';
import { Animated, PanResponder } from 'react-native';

export function useOwnerAiAssistant(t: (key: string) => string) {
  const [showAiModal, setShowAiModal] = useState(false);
  const [customMessages, setCustomMessages] = useState<any[]>([]);
  const [aiInputText, setAiInputText] = useState('');

  const aiMessages = useMemo(
    () => [
      {
        id: '1',
        text:
          t('ai_assistant_greeting_owner') ||
          'Hello! I am your Rennto AI Assistant. Ask me anything about managing your project (e.g., adding tenants, editing building, payments).',
        sender: 'ai',
      },
      ...customMessages,
    ],
    [t, customMessages]
  );

  // --- AI Assistant Draggable State ---
  const [aiPan] = useState(() => new Animated.ValueXY());
  const [aiPanResponder] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) =>
        Math.abs(gestureState.dx) > 2 || Math.abs(gestureState.dy) > 2,
      onPanResponderGrant: () => {
        aiPan.setOffset({
          x: (aiPan.x as any)._value,
          y: (aiPan.y as any)._value,
        });
        aiPan.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: Animated.event([null, { dx: aiPan.x, dy: aiPan.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: () => {
        aiPan.flattenOffset();
      },
    })
  );

  const handleSendAiMessage = () => {
    if (!aiInputText.trim()) return;

    const userMsg = {
      id: Date.now().toString(),
      text: aiInputText.trim(),
      sender: 'user',
    };

    setCustomMessages((prev) => [...prev, userMsg]);
    setAiInputText('');

    setTimeout(() => {
      let aiReply =
        'I can help with tenants, payments, expenses, building management, blocked tenants, and support. Please ask your question.';
      const lowerQ = userMsg.text.toLowerCase();

      switch (true) {
        case lowerQ === 'hi' || lowerQ === 'hello' || lowerQ === 'hey' || lowerQ === 'hii':
          aiReply = 'Hello! 👋 How can I help you manage your property today?';
          break;
        case lowerQ.includes('how are you'):
          aiReply =
            "I'm doing great, thank you! Ready to help you with Rennto. What do you need assistance with?";
          break;
        case lowerQ.includes('tenant') || lowerQ.includes('add tenant'):
          aiReply =
            "To add a tenant, go to the Home tab and tap on an empty bed or room marked with a green '+' icon.";
          break;
        case lowerQ.includes('edit') || lowerQ.includes('layout') || lowerQ.includes('building'):
          aiReply =
            "You can edit your building layout by tapping 'Edit Building' under Property details or the pencil icon on the Home screen.";
          break;
        case lowerQ.includes('payment') || lowerQ.includes('pay') || lowerQ.includes('cash'):
          aiReply =
            "Go to the Payments tab, select the tenant, and tap 'Mark as Paid'. Tenants can also upload payment screenshots from their app.";
          break;
        case lowerQ.includes('expense') || lowerQ.includes('spend'):
          aiReply =
            'You can view and manage property expenses from the Payments & Expenses section.';
          break;
        case lowerQ.includes('issue') || lowerQ.includes('complain') || lowerQ.includes('problem'):
          aiReply =
            'Open Service Desk from the bottom tab to view and resolve tenant complaints.\n\nNeed additional help?\n📞 Support: +91 9542704244';
          break;
        case lowerQ.includes('remove') || lowerQ.includes('delete') || lowerQ.includes('vacate'):
          aiReply =
            'To vacate a tenant, tap the occupied bed and select the remove/vacate option.';
          break;
        case lowerQ.includes('block tenant') || lowerQ.includes('blocked tenant'):
          aiReply =
            'You can block a tenant from the Vacant Tenant section. Select the tenant, tap Block Tenant, choose a reason, and confirm.';
          break;
        case lowerQ.includes('support') ||
          lowerQ.includes('help') ||
          lowerQ.includes('contact') ||
          lowerQ.includes('customer care'):
          aiReply =
            'Rennto Support\n\n📞 +91 9542704244\n📧 support@rennto.com\n\nWe are here to help you.';
          break;
        case lowerQ.includes('thank') || lowerQ.includes('thanks'):
          aiReply = "You're welcome! 😊 Let me know if you need anything else.";
          break;
        default:
          aiReply =
            'I can help with tenants, payments, expenses, building management, blocked tenants, and support. Please ask your question.';
          break;
      }

      setCustomMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          text: aiReply,
          sender: 'ai',
        },
      ]);
    }, 800);
  };

  return {
    showAiModal,
    setShowAiModal,
    aiMessages,
    aiInputText,
    setAiInputText,
    aiPan,
    aiPanResponder,
    handleSendAiMessage,
  };
}
