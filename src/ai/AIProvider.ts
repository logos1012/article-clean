import { CleanOptions, CleanResult, CostEstimate } from '../types';

export interface AIProvider {
  name: string;
  modelId: string;

  clean(content: string, options: CleanOptions): Promise<CleanResult>;
  estimateCost(content: string): Promise<CostEstimate>;
}
