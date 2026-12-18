import { useNetworkContext } from '../context/NetworkContext';

export const useNetwork = () => {
  return useNetworkContext();
};

export default useNetwork;
