import { supabase } from '@/api/supabaseClient';

export const analysesService = {
  async list(limit = 100) {
    const { data, error } = await supabase
      .from('analyses')
      .select('*')
      .order('created_date', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data;
  },

  async create(analysisData) {
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from('analyses')
      .insert({ ...analysisData, user_id: user.id })
      .select()
      .single();
    if (error) throw error;
    return data;
  },
};
