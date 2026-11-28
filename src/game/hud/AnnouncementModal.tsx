// 전체공지 모달: admin/lead 가 메시지를 입력하고 전송합니다.
import { useState } from 'react';
import { sendAnnouncement } from '../../checklist/api';

interface Props {
  onClose: () => void;
  pushToast: (msg: string, kind?: 'ok' | 'error') => void;
}

export function AnnouncementModal({ onClose, pushToast }: Props) {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const remaining = 300 - message.length;

  const handleSend = async () => {
    if (!message.trim() || sending) return;
    setSending(true);
    try {
      await sendAnnouncement(message.trim());
      pushToast('전체공지를 전송했습니다', 'ok');
      onClose();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : '전송에 실패했습니다', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 100,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.55)',
    }}>
      <div style={{
        background: '#1e1e2e', color: '#fff', borderRadius: 14,
        padding: '28px 28px 24px', width: 'min(440px, calc(100vw - 32px))',
        boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
      }}>
        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>📢 전체공지</div>

        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value.slice(0, 300))}
          placeholder="전체 구성원에게 전달할 내용을 입력하세요"
          rows={5}
          style={{
            width: '100%', boxSizing: 'border-box',
            background: '#2a2a3e', color: '#fff', border: '1px solid #444',
            borderRadius: 8, padding: '10px 12px', fontSize: 14,
            resize: 'vertical', outline: 'none',
          }}
        />
        <div style={{ textAlign: 'right', fontSize: 12, color: remaining < 30 ? '#f87171' : '#888', marginTop: 4 }}>
          {remaining}자 남음
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 16, justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '9px 20px', borderRadius: 8, border: 'none',
              background: '#3a3a50', color: '#ccc', cursor: 'pointer', fontSize: 14,
            }}
          >
            취소
          </button>
          <button
            type="button"
            onClick={handleSend}
            disabled={!message.trim() || sending}
            style={{
              padding: '9px 20px', borderRadius: 8, border: 'none',
              background: message.trim() && !sending ? '#f59e0b' : '#555',
              color: '#fff', cursor: message.trim() && !sending ? 'pointer' : 'not-allowed',
              fontWeight: 700, fontSize: 14,
            }}
          >
            {sending ? '전송 중…' : '공지 전송'}
          </button>
        </div>
      </div>
    </div>
  );
}
