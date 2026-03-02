import { supabase } from '@/api/supabaseClient';

export const tradingRecommendationsService = {
  async list(limit = 100) {
    const { data, error } = await supabase
      .from('trading_recommendations')
      .select('*')
      .order('created_date', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data;
  },

  async getById(id) {
    const { data, error } = await supabase
      .from('trading_recommendations')
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    return data;
  },

  async create(recData) {
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from('trading_recommendations')
      .insert({ ...recData, user_id: user.id })
      .select()
      .single();
    if (error) throw error;
    return data;
  },
};
