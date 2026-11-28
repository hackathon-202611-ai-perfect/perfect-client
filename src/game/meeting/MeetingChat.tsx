// 회의 중 채팅 — 사이드 패널, IME 처리, 링크 렌더링, 미읽음 뱃지.
// open/onClose 는 MeetingConference 가 제어한다.
import { memo, useState, useRef, useEffect, useCallback } from 'react';
import { useChat } from '@livekit/components-react';
import type { ReceivedChatMessage } from '@livekit/components-react';

interface MeetingChatProps {
  localNickname: string;
  open: boolean;
  onClose: () => void;
}

function fmt(ts: number) {
  return new Date(ts).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
}

const URL_RE = /https?:\/\/[^\s<>"]+/g;

/** 메시지 텍스트에서 URL을 찾아 <a> 로 감싼다. */
function renderText(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  URL_RE.lastIndex = 0;
  while ((m = URL_RE.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push(
      <a key={m.index} href={m[0]} target="_blank" rel="noopener noreferrer" className="mc-chat-link">
        {m[0]}
      </a>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export const MeetingChat = memo(function MeetingChat({ localNickname, open, onClose }: MeetingChatProps) {
  const { chatMessages, send, isSending } = useChat();
  const [input, setInput] = useState('');
  const [composing, setComposing] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const prevLen = useRef(0);

  // 패널이 열릴 때마다 스크롤 최하단 + 포커스
  useEffect(() => {
    if (!open) return;
    setTimeout(() => {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
      inputRef.current?.focus();
    }, 50);
  }, [open]);

  // 새 메시지 도착 시 — 열려 있으면 스크롤
  useEffect(() => {
    if (chatMessages.length <= prevLen.current) { prevLen.current = chatMessages.length; return; }
    prevLen.current = chatMessages.length;
    if (open) {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [chatMessages.length, open]);

  const handleSend = useCallback(() => {
    const text = input.trim();
    if (!text || isSending) return;
    send(text);
    setInput('');
  }, [input, isSending, send]);

  const handleKey = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    // IME 조합 중엔 Enter 무시
    if (composing) return;
    // 채팅 입력창에서 Phaser/Ctrl+D/E 단축키가 올라가지 않도록 막기
    if (e.ctrlKey && (e.key === 'd' || e.key === 'D' || e.key === 'e' || e.key === 'E')) {
      e.stopPropagation();
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }, [composing, handleSend]);

  // 채팅 패널 내 모든 키 이벤트가 Phaser 로 흘러가지 않도록 막기
  const stopPropagation = useCallback((e: React.KeyboardEvent) => {
    e.stopPropagation();
  }, []);

  return (
    <div className={`mc-chat-side-panel${open ? '' : ' mc-chat-side-panel--hidden'}`} onKeyDown={stopPropagation} aria-hidden={!open}>
      {/* 헤더 */}
      <div className="mc-chat-panel__head">
        <span>채팅</span>
        <button type="button" className="mc-chat-panel__close" onClick={onClose} aria-label="채팅 닫기">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
          </svg>
        </button>
      </div>

      {/* 메시지 목록 */}
      <div className="mc-chat-panel__list" ref={listRef}>
        <p className="mc-chat-panel__notice">회의 중에만 보이는 채팅이에요. 저장되지 않습니다.</p>
        {chatMessages.length === 0 && (
          <p className="mc-chat-panel__empty">아직 메시지가 없습니다</p>
        )}
        {chatMessages.map((msg: ReceivedChatMessage) => {
          const sender = msg.from?.name ?? msg.from?.identity ?? '알 수 없음';
          const isSelf = msg.from?.name === localNickname || msg.from?.identity === localNickname;
          return (
            <div key={msg.timestamp + (msg.from?.identity ?? '')} className={`mc-chat-msg${isSelf ? ' mc-chat-msg--self' : ''}`}>
              <div className="mc-chat-msg__meta">
                <span className="mc-chat-msg__nick">{isSelf ? '나' : sender}</span>
                <span className="mc-chat-msg__time">{fmt(msg.timestamp)}</span>
              </div>
              <p className="mc-chat-msg__text">{renderText(msg.message)}</p>
            </div>
          );
        })}
      </div>

      {/* 입력 */}
      <div className="mc-chat-panel__input">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKey}
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={() => setComposing(false)}
          placeholder="메시지 입력…"
          aria-label="채팅 메시지 입력"
          maxLength={500}
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={!input.trim() || isSending}
          aria-label="전송"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
          </svg>
        </button>
      </div>
    </div>
  );
});
