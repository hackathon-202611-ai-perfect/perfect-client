// 채팅 패널: 메시지 목록 + 입력창. 오피스 HUD 왼쪽 하단에 표시.
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
// shared 계약에 추가 예정 — 그 전까지 로컬 타입 사용
interface ChatMessage { id: string; senderId: string; senderName: string; nickname?: string; content: string; createdAt: string; }

interface Props {
  messages: ChatMessage[];
  onSend: (content: string) => void;
}

const CHAT_MAX_LENGTH = 500;

function formatTime(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function ChatPanel({ messages, onSend }: Props) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [unread, setUnread] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const prevLen = useRef(messages.length);

  useEffect(() => {
    if (messages.length > prevLen.current) {
      if (open) {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
      } else {
        setUnread((n) => n + (messages.length - prevLen.current));
      }
    }
    prevLen.current = messages.length;
  }, [messages.length, open]);

  useEffect(() => {
    if (open) {
      setUnread(0);
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
      inputRef.current?.focus();
    }
  }, [open]);

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    onSend(text);
    setInput('');
  };

  const handleKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
    e.stopPropagation();
  };

  if (!open) {
    return (
      <button type="button" className="office-panel office-chat-toggle" onClick={() => setOpen(true)}>
        💬 채팅{unread > 0 && <span className="office-chat-badge">{unread > 99 ? '99+' : unread}</span>}
      </button>
    );
  }

  return (
    <div className="office-panel office-chat">
      <div className="office-chat__head">
        <span className="office-chat__title">채팅</span>
        <button type="button" className="office-btn office-btn--icon" onClick={() => setOpen(false)} aria-label="닫기">✕</button>
      </div>
      <div className="office-chat__list" ref={listRef}>
        {messages.length === 0 && <p className="office-chat__empty">아직 메시지가 없습니다</p>}
        {messages.map((m) => (
          <div key={m.id} className="office-chat__msg">
            <span className="office-chat__nick">{m.nickname}</span>
            <span className="office-chat__time">{formatTime(m.createdAt)}</span>
            <span className="office-chat__text">{m.content}</span>
          </div>
        ))}
      </div>
      <div className="office-chat__input">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value.slice(0, CHAT_MAX_LENGTH))}
          onKeyDown={handleKey}
          placeholder="메시지를 입력하세요"
          maxLength={CHAT_MAX_LENGTH}
        />
        <button type="button" className="office-btn office-btn--primary" onClick={handleSend} disabled={!input.trim()}>전송</button>
      </div>
    </div>
  );
}
