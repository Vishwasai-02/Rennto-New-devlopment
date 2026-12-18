import { useState } from 'react';
import { MONTH_NAMES, filterTenants } from '../OwnerPayments.constants';

interface UseOwnerPaymentDateFilterProps {
  tenantData: any[];
}

export function useOwnerPaymentDateFilter({ tenantData }: UseOwnerPaymentDateFilterProps) {
  const getInitialMonth = () => {
    const d = new Date();
    return `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
  };

  const [selectedMonth, setSelectedMonth] = useState(getInitialMonth());
  const [filterTab, setFilterTab] = useState<'all' | 'due' | 'paid'>('all');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [filterByDate, setFilterByDate] = useState(false);

  const handleSelectDate = (date: Date) => {
    setSelectedDate(date);
    setFilterByDate(true);
  };

  const handleClearDateFilter = () => {
    setFilterByDate(false);
  };

  const handleMonthChange = (direction: 'prev' | 'next' | number) => {
    const currentYear = parseInt(selectedMonth.split(' ')[1]);
    const currentMonthIndex = MONTH_NAMES.indexOf(selectedMonth.split(' ')[0]);
    const isPrev = direction === 'prev' || direction === -1;
    let newMonthIndex = isPrev ? currentMonthIndex - 1 : currentMonthIndex + 1;
    let newYear = currentYear;

    if (newMonthIndex < 0) {
      newMonthIndex = 11;
      newYear -= 1;
    } else if (newMonthIndex > 11) {
      newMonthIndex = 0;
      newYear += 1;
    }

    setSelectedMonth(`${MONTH_NAMES[newMonthIndex]} ${newYear}`);
    setFilterByDate(false);
  };

  const handleSelectMonth = (monthOrMonthYear: string, year?: number) => {
    if (year !== undefined) {
      setSelectedMonth(`${monthOrMonthYear} ${year}`);
    } else {
      setSelectedMonth(monthOrMonthYear);
    }
    setFilterByDate(false);
  };

  const filteredTenants = filterTenants(
    tenantData,
    selectedMonth,
    selectedDate,
    filterByDate,
    filterTab
  );

  const dueTenants = tenantData.filter((t) => t.status === 'due');

  return {
    selectedMonth,
    setSelectedMonth,
    filterTab,
    setFilterTab,
    selectedDate,
    setSelectedDate,
    filterByDate,
    setFilterByDate,
    handleSelectDate,
    handleClearDateFilter,
    handleMonthChange,
    handleSelectMonth,
    filteredTenants,
    dueTenants,
  };
}

export default useOwnerPaymentDateFilter;
