// 회의실 LiveKit 연결 훅: zone·트랙·소켓을 받아 연결 상태와 원격 참석자 목록을 노출.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Room, RoomEvent, type RemoteParticipant } from 'livekit-client';
import type { MeetingTokenAck, ZoneKind } from '@office/shared';
import type { OfficeSocket } from '../net/socket';
import { connectMeetingRoom, getParticipantInfo, type RemoteParticipantInfo } from './meetingRoom';
import type { MediaDeviceState } from './useMeetingMedia';

export type RoomConnectionStatus = 'idle' | 'requesting-token' | 'connecting' | 'connected' | 'reconnecting' | 'failed' | 'disconnected';

export interface MeetingRoomState {
  status: RoomConnectionStatus;
  errorMessage: string | null;
  participants: RemoteParticipantInfo[];
  canPlayAudio: boolean;
  startAudio: () => Promise<void>;
}

interface UseMeetingRoomOptions {
  socket: OfficeSocket | null;
  selfZone: ZoneKind;
  camera: MediaDeviceState;
  mic: MediaDeviceState;
}

export function useMeetingRoom({ socket, selfZone, camera, mic }: UseMeetingRoomOptions): MeetingRoomState {
  const [status, setStatus] = useState<RoomConnectionStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [participants, setParticipants] = useState<RemoteParticipantInfo[]>([]);
  const [canPlayAudio, setCanPlayAudio] = useState(true);

  const roomRef = useRef<Room | null>(null);
  const disconnectRef = useRef<(() => Promise<void>) | null>(null);
  const reqIdRef = useRef(0);

  const updateParticipants = useCallback((room: Room) => {
    setParticipants([...room.remoteParticipants.values()].map(getParticipantInfo));
  }, []);

  const cleanupRoom = useCallback(async () => {
    ++reqIdRef.current;
    if (disconnectRef.current) {
      try { await disconnectRef.current(); } catch { /* 무시 */ }
      disconnectRef.current = null;
    }
    roomRef.current = null;
    setParticipants([]);
  }, []);

  useEffect(() => {
    if (selfZone !== 'meeting' || !socket) {
      if (roomRef.current) {
        cleanupRoom().then(() => { setStatus('idle'); setErrorMessage(null); });
      }
      return;
    }
    if (roomRef.current) return; // 이미 연결 중

    const reqId = ++reqIdRef.current;
    setStatus('requesting-token');
    setErrorMessage(null);

    socket.emit('meeting:token', (res: MeetingTokenAck) => {
      if (reqId !== reqIdRef.current) return; // 취소됨

      if (!res.ok) {
        setStatus('failed');
        setErrorMessage(res.error);
        return;
      }

      setStatus('connecting');

      const camTrack = camera.stream?.getVideoTracks()[0] ?? null;
      const micTrack = mic.stream?.getAudioTracks()[0] ?? null;

      connectMeetingRoom({ url: res.url, token: res.token, cameraTrack: camTrack, micTrack: micTrack })
        .then(({ room, disconnect }) => {
          if (reqId !== reqIdRef.current) {
            disconnect().catch(() => {});
            return;
          }

          roomRef.current = room;
          disconnectRef.current = disconnect;

          // 참석자 이벤트 등록
          const refresh = () => updateParticipants(room);
          room.on(RoomEvent.ParticipantConnected, refresh);
          room.on(RoomEvent.ParticipantDisconnected, refresh);
          room.on(RoomEvent.TrackSubscribed, refresh);
          room.on(RoomEvent.TrackUnsubscribed, refresh);
          room.on(RoomEvent.TrackMuted, refresh);
          room.on(RoomEvent.TrackUnmuted, refresh);
          room.on(RoomEvent.ActiveSpeakersChanged, refresh);
          room.on(RoomEvent.Reconnecting, () => setStatus('reconnecting'));
          room.on(RoomEvent.Reconnected, () => setStatus('connected'));
          room.on(RoomEvent.Disconnected, () => {
            if (reqId !== reqIdRef.current) return;
            setStatus('disconnected');
            roomRef.current = null;
            disconnectRef.current = null;
            setParticipants([]);
          });
          room.on(RoomEvent.AudioPlaybackStatusChanged, () => {
            setCanPlayAudio(room.canPlaybackAudio);
          });

          setCanPlayAudio(room.canPlaybackAudio);
          setStatus('connected');
          updateParticipants(room);
        })
        .catch((err) => {
          if (reqId !== reqIdRef.current) return;
          console.error('[meeting] LiveKit 연결 실패:', err);
          setStatus('failed');
          setErrorMessage('회의 서버에 연결할 수 없습니다');
        });
    });
  }, [selfZone, socket, camera.stream, mic.stream, cleanupRoom, updateParticipants]);

  // 언마운트 정리
  useEffect(() => {
    return () => { cleanupRoom(); };
  }, [cleanupRoom]);

  const startAudio = useCallback(async () => {
    await roomRef.current?.startAudio();
  }, []);

  return { status, errorMessage, participants, canPlayAudio, startAudio };
}
