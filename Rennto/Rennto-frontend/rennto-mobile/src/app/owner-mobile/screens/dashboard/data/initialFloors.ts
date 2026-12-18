import { FloorData, RoomData } from '../components/FloorCard';

export { FloorData, RoomData };

/**
 * Generate initial 20 floors (Floor 1 to Floor 20),
 * each with 10 rooms, and each room with 4 beds.
 */
export const generateInitialFloors = (): FloorData[] => {
  const result: FloorData[] = [];
  for (let f = 1; f <= 20; f++) {
    const rooms: RoomData[] = [];
    for (let r = 1; r <= 10; r++) {
      const roomNum = f < 10 ? `${f}0${r}` : `${f}${r < 10 ? '0' + r : r}`;
      rooms.push({
        id: `f${f}-r${r}`,
        number: roomNum,
        beds: 4,
        occupied: 0,
      });
    }
    result.push({
      id: `floor-${f}`,
      floorNumber: f,
      label: `F${f}`,
      rooms,
    });
  }
  return result;
};
