// 팔레트에 표시할 타일 종류별 이름·설명·단축키.
import type { TileKind } from '@office/shared';

export interface TileInfo {
  kind: TileKind;
  label: string;
  hint: string;
  key: string;
}

export const TILE_LIST: TileInfo[] = [
  { kind: 'floor', label: '바닥', hint: '걸을 수 있는 기본 바닥', key: '1' },
  { kind: 'wall', label: '벽', hint: '지나갈 수 없음', key: '2' },
  { kind: 'meeting', label: '회의실', hint: '이어진 칸 묶음이 회의실 1개', key: '3' },
  { kind: 'desk', label: '책상', hint: '옆 바닥이 그 사람의 자리', key: '4' },
  { kind: 'plant', label: '화분', hint: '장식 (지나갈 수 없음)', key: '5' },
  { kind: 'spawn', label: '입장 지점', hint: '처음 나타나는 위치', key: '6' },
  { kind: 'void', label: '빈 공간', hint: '맵 바깥 (검정)', key: '7' },
  { kind: 'partition_cross', label: '십자 칸막이', hint: '+ 형태 칸막이 (회전 불가)', key: '8' },
  { kind: 'partition_line', label: '일자 칸막이', hint: 'ㅡ 형태 칸막이 (Q로 회전)', key: '9' },
  { kind: 'restroom', label: '화장실 바닥', hint: '화장실 구역 바닥 (4x4 권장)', key: '0' },
  { kind: 'toilet', label: '변기', hint: '화장실 안 변기 (이동 불가)', key: '-' },
  { kind: 'sink', label: '세면대', hint: '화장실 안 세면대 (이동 불가)', key: '=' },
];

export const tileLabel = (k: TileKind) => TILE_LIST.find((t) => t.kind === k)?.label ?? k;
