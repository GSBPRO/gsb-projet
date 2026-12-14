import useLoader from '../../utils/useLoader.js';
import { getCatalogue } from './productService.js';

export default function useCatalogue() {
  return useLoader(getCatalogue);
}
