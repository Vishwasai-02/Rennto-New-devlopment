export interface Coordinates {
  latitude: number;
  longitude: number;
}

export const getCurrentLocation = async (): Promise<Coordinates> => {
  return { latitude: 17.4486, longitude: 78.3908 }; // Hyderabad
};
