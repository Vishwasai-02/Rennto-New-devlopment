import React, { createContext, useState, ReactNode } from "react";

export interface BookingContextType {
  userPhone?: string;
  refreshTrigger?: number;
  setRefreshTrigger?: React.Dispatch<React.SetStateAction<number>>;
  fetchUnreadCount?: () => void;
  fetchRequests?: () => void;
}

export const BookingContext = createContext<BookingContextType>({
  refreshTrigger: 0,
});

export const BookingProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  return (
    <BookingContext.Provider
      value={{
        refreshTrigger,
        setRefreshTrigger,
        fetchUnreadCount: () => {},
        fetchRequests: () => {},
      }}
    >
      {children}
    </BookingContext.Provider>
  );
};

export default BookingContext;
