import { Floor, Room, Tenant } from '../../app/owner-mobile/screens/dashboard/domain/building.types';

export const LOCAL_FLOORS_KEY = '@local_floors_data';
export const BLOCKED_TENANTS_KEY = '@rennto_blocked_tenants';

export const getLocalFloorsKey = (p?: string | null) => {
  const clean = p ? p.replace(/\D/g, '').slice(-10) : '';
  return clean ? `@local_floors_data_${clean}` : '@local_floors_data';
};

export function parseStayType(raw: string | undefined): 'hostel' | 'apartment' | 'commercial' {
  const lower = String(raw || '').toLowerCase();
  if (lower.includes('apartment')) return 'apartment';
  if (lower.includes('commercial')) return 'commercial';
  return 'hostel';
}

export function convertFloors(rawFloors: any[]): Floor[] {
  if (!Array.isArray(rawFloors) || rawFloors.length === 0) {
    return [];
  }

  return rawFloors.map((floorItem: any, idx: number) => {
    let floorNo = idx + 1;
    if (floorItem.floorNo !== undefined && !isNaN(Number(floorItem.floorNo))) {
      floorNo = Number(floorItem.floorNo);
    } else if (floorItem.floorNumber !== undefined && !isNaN(Number(floorItem.floorNumber))) {
      floorNo = Number(floorItem.floorNumber);
    } else {
      const match = String(floorItem.name || floorItem.label || '').match(/\d+/);
      if (match) {
        floorNo = parseInt(match[0], 10);
      }
    }

    const label = floorItem.label || floorItem.name || floorItem.floorName || `Floor ${floorNo}`;
    const floorId = String(floorItem.id || `floor-${floorNo}-${idx}`);

    const rawRooms = Array.isArray(floorItem.rooms) ? floorItem.rooms : [];
    const rooms: Room[] = rawRooms.map((roomItem: any, rIdx: number) => {
      const roomNo = String(
        roomItem.roomNo ||
        roomItem.number ||
        roomItem.room_number ||
        roomItem.roomNumber ||
        `${floorNo}${rIdx + 1 < 10 ? '0' : ''}${rIdx + 1}`
      );
      const roomId = String(roomItem.id || `room-${roomNo}-${rIdx}`);
      const roomLabel = String(roomItem.label || roomNo);

      let beds = 1;
      if (roomItem.bedCount !== undefined && !isNaN(Number(roomItem.bedCount))) {
        beds = Math.max(1, Number(roomItem.bedCount));
      } else if (typeof roomItem.beds === 'number' && !isNaN(roomItem.beds)) {
        beds = Math.max(1, roomItem.beds);
      } else if (
        typeof roomItem.beds === 'string' &&
        roomItem.beds.trim() !== '' &&
        !isNaN(Number(roomItem.beds))
      ) {
        beds = Math.max(1, Number(roomItem.beds));
      } else if (Array.isArray(roomItem.beds) && roomItem.beds.length > 0) {
        beds = roomItem.beds.length;
      } else if (roomItem.sharing) {
        const matchSharing = String(roomItem.sharing).match(/\d+/);
        if (matchSharing) {
          beds = Math.max(1, parseInt(matchSharing[0], 10));
        }
      } else if (roomItem.roomType || roomItem.room_type) {
        const matchType = String(roomItem.roomType || roomItem.room_type).match(/\d+/);
        if (matchType) {
          beds = Math.max(1, parseInt(matchType[0], 10));
        }
      }

      const isAc = Boolean(
        roomItem.isAc === true ||
        roomItem.is_ac === true ||
        roomItem.acType === 'AC' ||
        roomItem.ac_type === 'AC' ||
        roomItem.ac === true ||
        String(roomItem.acType || roomItem.ac_type || '').toUpperCase() === 'AC'
      );
      const acType = isAc ? 'AC' : 'Non AC';
      const rent = roomItem.rent !== undefined ? roomItem.rent : roomItem.price;
      const price = roomItem.price !== undefined ? roomItem.price : roomItem.rent;
      const acExtraCharge = roomItem.acExtraCharge !== undefined ? roomItem.acExtraCharge : roomItem.ac_extra_charge;
      const sharing = roomItem.sharing || roomItem.sharingType || `${beds} Sharing`;

      const tenants: Tenant[] = Array.isArray(roomItem.tenants)
        ? roomItem.tenants.map((t: any, tIdx: number) => {
            const parsedBedDigits = parseInt(
              String(t.bed ?? t.bedNumber ?? t.bedNo ?? '').replace(/\D/g, ''),
              10
            );
            const bedNum = !isNaN(parsedBedDigits) && parsedBedDigits > 0 ? parsedBedDigits : tIdx + 1;
            const tAcRaw = String(t.roomAcType || t.room_ac_type || '').trim().toUpperCase();
            const tIsAc =
              typeof t.isAc === 'boolean'
                ? t.isAc
                : tAcRaw
                ? tAcRaw === 'AC'
                : isAc;
            return {
              id: String(t.id || `tenant-${Date.now()}-${tIdx}`),
              name: String(t.name || 'Tenant'),
              phone: String(t.phone || ''),
              bed: bedNum,
            rent: String(t.rent || '0'),
            checkIn: String(t.checkIn || new Date().toISOString().split('T')[0]),
            checkInTime: t.checkInTime ? String(t.checkInTime) : (t.check_in_time ? String(t.check_in_time) : ''),
            checkOut: t.checkOut ? String(t.checkOut) : undefined,
            vacatedDate: t.vacatedDate ? String(t.vacatedDate) : undefined,
            vacatedTime: t.vacatedTime ? String(t.vacatedTime) : undefined,
            vacatedAt: t.vacatedAt ? String(t.vacatedAt) : undefined,
            isVacated: Boolean(t.isVacated),
            roomAcType: tIsAc ? 'AC' : 'Non-AC',
            isAc: tIsAc,
            sharing: String(t.sharing || t.sharingType || sharing),
            idUri:
              t.idUri ||
              t.id_uri ||
              t.aadharUri ||
              t.aadhar_uri ||
              t.aadhaarFrontImage ||
              t.aadhaarUrl ||
              t.aadhar_card,
            aadhaarFrontImage: t.aadhaarFrontImage || t.aadhaar_front_image || t.idUri || t.id_uri || '',
            aadhaarBackImage: t.aadhaarBackImage || t.aadhaar_back_image || '',
            idProofStatus: t.idProofStatus || t.id_proof_status || '',
            joiningRequestId: t.joiningRequestId || t.joining_request_id || '',
            aadharId:
              t.aadharId ||
              t.aadhar_id ||
              t.aadhaarNumber ||
              t.aadhaar_number,
            hasApp: Boolean(t.hasApp),
            floor: floorNo,
            roomno: Number(roomNo) || undefined,
            status: t.status || 'Active',
            isBlocked: t.status === 'Blocked' || Boolean(t.isBlocked),
          };
          })
        : [];

      return {
        id: roomId,
        roomNo,
        label: roomLabel,
        beds,
        tenants,
        isAc,
        acType,
        sharing,
        rent,
        price,
        acExtraCharge,
      };
    });

    return {
      id: floorId,
      floorNo,
      label,
      rooms,
    };
  });
}
