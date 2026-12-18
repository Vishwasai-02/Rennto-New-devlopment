import { Floor, PropertyDetails } from '../domain/building.types';

export const DEMO_PROPERTY_DETAILS: PropertyDetails = {
  id: 'PROP-67',
  name: '67histel',
  ownerName: 'Nagaraju',
  ownerPhone: '+91 98765 43210',
  address: 'Sri Vishnu abode, Hyderabad, Telangana',
  stayType: 'hostel',
  unreadCount: 1,
};

export const DEMO_FLOORS: Floor[] = [
  {
    id: 'floor-1',
    floorNo: 1,
    label: 'Floor 1',
    rooms: [
      {
        id: 'room-101',
        roomNo: 101,
        label: '101',
        beds: 5,
        tenants: [],
      },
      {
        id: 'room-102',
        roomNo: 102,
        label: '102',
        beds: 4,
        tenants: [],
      },
      {
        id: 'room-103',
        roomNo: 103,
        label: '103',
        beds: 1,
        tenants: [],
      },
      {
        id: 'room-104',
        roomNo: 104,
        label: '104',
        beds: 2,
        tenants: [],
      },
    ],
  },
  {
    id: 'floor-2',
    floorNo: 2,
    label: 'Floor 2',
    rooms: [
      {
        id: 'room-201',
        roomNo: 201,
        label: '201',
        beds: 4,
        tenants: [
          {
            id: 'tenant-201-1',
            name: 'Ramesh Kumar',
            phone: '9848022338',
            bed: 1,
            rent: '6500',
            checkIn: '2026-01-10',
            floor: 2,
            roomno: 201,
            status: 'Active',
          },
        ],
      },
      {
        id: 'room-202',
        roomNo: 202,
        label: '202',
        beds: 3,
        tenants: [],
      },
    ],
  },
  {
    id: 'floor-3',
    floorNo: 3,
    label: 'Floor 3',
    rooms: [
      {
        id: 'room-301',
        roomNo: 301,
        label: '301',
        beds: 3,
        tenants: [
          {
            id: 'tenant-301-1',
            name: 'Anil Reddy',
            phone: '9849011223',
            bed: 1,
            rent: '7000',
            checkIn: '2026-02-01',
            floor: 3,
            roomno: 301,
            status: 'Active',
          },
        ],
      },
      {
        id: 'room-302',
        roomNo: 302,
        label: '302',
        beds: 3,
        tenants: [],
      },
      {
        id: 'room-303',
        roomNo: 303,
        label: '303',
        beds: 2,
        tenants: [],
      },
    ],
  },
  {
    id: 'floor-4',
    floorNo: 4,
    label: 'Floor 4',
    rooms: [
      {
        id: 'room-401',
        roomNo: 401,
        label: '401',
        beds: 2,
        tenants: [],
      },
      {
        id: 'room-402',
        roomNo: 402,
        label: '402',
        beds: 1,
        tenants: [],
      },
    ],
  },
];
