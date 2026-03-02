import { supabase } from '@/api/supabaseClient';

export const tradeResultsService = {
  async list(limit = 100) {
    const { data, error } = await supabase
      .from('trade_results')
      .select('*')
      .order('created_date', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data;
  },

  async filterByAnalysisId(analysisId) {
    const { data, error } = await supabase
      .from('trade_results')
      .select('*')
      .eq('analysis_id', analysisId);
    if (error) throw error;
    return data;
  },

  async getByAnalysisId(analysisId) {
    const { data, error } = await supabase
      .from('trade_results')
      .select('*')
      .eq('analysis_id', analysisId)
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  async create(resultData) {
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from('trade_results')
      .insert({ ...resultData, user_id: user.id })
      .select()
      .single();
    if (error) throw error;
    return data;
  },
};
