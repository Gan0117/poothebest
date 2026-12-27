-- Switch read-only leaderboard RPC to SECURITY INVOKER since public.rankings allows public SELECT.
alter function public.get_leaderboard_with_rank(int) security invoker;
