CREATE TABLE public.app_owner (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  user_id uuid NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.app_owner TO authenticated;
GRANT ALL ON public.app_owner TO service_role;
ALTER TABLE public.app_owner ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads own row" ON public.app_owner FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE FUNCTION public.is_owner() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.app_owner WHERE user_id = auth.uid())
$$;
REVOKE EXECUTE ON FUNCTION public.is_owner() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_owner() TO authenticated, service_role;

CREATE FUNCTION public.claim_single_owner() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.app_owner) THEN
    RAISE EXCEPTION 'single_owner_only';
  END IF;
  INSERT INTO public.app_owner (user_id) VALUES (NEW.id);
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.claim_single_owner() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created_claim_owner AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.claim_single_owner();

-- Book content
CREATE TABLE public.lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter int NOT NULL DEFAULT 1,
  position int NOT NULL,
  title text NOT NULL,
  UNIQUE (chapter, position)
);
CREATE TABLE public.rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter int NOT NULL DEFAULT 1,
  number int NOT NULL,
  lesson_id uuid NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  title text,
  body text NOT NULL,
  image_url text,
  UNIQUE (chapter, number)
);
CREATE INDEX rules_lesson_id_idx ON public.rules (lesson_id);
CREATE TABLE public.questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_id uuid NOT NULL REFERENCES public.rules(id) ON DELETE CASCADE,
  source text NOT NULL DEFAULT 'book' CHECK (source IN ('book','generated')),
  position int NOT NULL DEFAULT 0,
  stem text NOT NULL,
  image_url text,
  choices jsonb NOT NULL CHECK (jsonb_typeof(choices) = 'array' AND jsonb_array_length(choices) = 4),
  correct_index smallint NOT NULL CHECK (correct_index BETWEEN 0 AND 3),
  hint text,
  solution text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX questions_rule_id_idx ON public.questions (rule_id, source);
GRANT SELECT ON public.lessons, public.rules, public.questions TO authenticated;
GRANT ALL ON public.lessons, public.rules, public.questions TO service_role;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads lessons" ON public.lessons FOR SELECT TO authenticated USING ((select public.is_owner()));
CREATE POLICY "Owner reads rules" ON public.rules FOR SELECT TO authenticated USING ((select public.is_owner()));
CREATE POLICY "Owner reads questions" ON public.questions FOR SELECT TO authenticated USING ((select public.is_owner()));

-- Segments
CREATE TABLE public.segments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  chapter int NOT NULL DEFAULT 1,
  title text NOT NULL,
  from_rule int NOT NULL,
  to_rule int NOT NULL,
  studied_on date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (from_rule >= 1 AND from_rule <= to_rule)
);
CREATE INDEX segments_user_idx ON public.segments (user_id, studied_on DESC);

CREATE FUNCTION public.segments_no_overlap() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.segments s
    WHERE s.user_id = NEW.user_id AND s.chapter = NEW.chapter AND s.id <> NEW.id
      AND s.from_rule <= NEW.to_rule AND s.to_rule >= NEW.from_rule
  ) THEN
    RAISE EXCEPTION 'segment_range_overlap';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER segments_no_overlap_trg BEFORE INSERT OR UPDATE ON public.segments
  FOR EACH ROW EXECUTE FUNCTION public.segments_no_overlap();

-- Sessions (tests / reviews) and their frozen records
CREATE TABLE public.sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  kind text NOT NULL CHECK (kind IN ('segment','daily','weekly','practice')),
  segment_id uuid REFERENCES public.segments(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'preview' CHECK (status IN ('preview','in_progress','review','done')),
  timing_mode text NOT NULL CHECK (timing_mode IN ('none','per_question','total')),
  seconds_limit int,
  current_index int NOT NULL DEFAULT 0,
  local_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
CREATE INDEX sessions_user_idx ON public.sessions (user_id, created_at DESC);
CREATE INDEX sessions_segment_idx ON public.sessions (segment_id);

CREATE TABLE public.session_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  question_id uuid NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  segment_id uuid REFERENCES public.segments(id) ON DELETE CASCADE,
  position int NOT NULL,
  choice_order smallint[] NOT NULL,
  selected_index smallint,
  is_correct boolean,
  guessed boolean NOT NULL DEFAULT false,
  hint_used boolean NOT NULL DEFAULT false,
  timed_out boolean NOT NULL DEFAULT false,
  time_spent_ms int NOT NULL DEFAULT 0,
  answered_at timestamptz,
  status_before text,
  status_after text,
  recalled_rule_id uuid REFERENCES public.rules(id) ON DELETE SET NULL,
  recall_correct boolean,
  UNIQUE (session_id, position)
);
CREATE INDEX session_items_user_idx ON public.session_items (user_id);
CREATE INDEX session_items_question_idx ON public.session_items (question_id);
CREATE INDEX session_items_segment_idx ON public.session_items (segment_id);
CREATE INDEX session_items_recalled_rule_idx ON public.session_items (recalled_rule_id);

CREATE TABLE public.question_states (
  user_id uuid NOT NULL DEFAULT auth.uid(),
  question_id uuid NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  segment_id uuid NOT NULL REFERENCES public.segments(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('correct','wavering','wrong','mastered')),
  streak int NOT NULL DEFAULT 0,
  last_streak_date date,
  correct_count int NOT NULL DEFAULT 0,
  wrong_count int NOT NULL DEFAULT 0,
  mastered_at date,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, question_id)
);
CREATE INDEX question_states_question_idx ON public.question_states (question_id);
CREATE INDEX question_states_segment_idx ON public.question_states (segment_id);

CREATE TABLE public.rule_marks (
  user_id uuid NOT NULL DEFAULT auth.uid(),
  rule_id uuid NOT NULL REFERENCES public.rules(id) ON DELETE CASCADE,
  starred boolean NOT NULL DEFAULT false,
  note text,
  PRIMARY KEY (user_id, rule_id)
);
CREATE INDEX rule_marks_rule_idx ON public.rule_marks (rule_id);

CREATE TABLE public.question_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  question_id uuid NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX question_reports_user_idx ON public.question_reports (user_id);
CREATE INDEX question_reports_question_idx ON public.question_reports (question_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.segments, public.sessions, public.session_items, public.question_states, public.rule_marks, public.question_reports TO authenticated;
GRANT ALL ON public.segments, public.sessions, public.session_items, public.question_states, public.rule_marks, public.question_reports TO service_role;
ALTER TABLE public.segments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rule_marks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages segments" ON public.segments FOR ALL TO authenticated
  USING (user_id = (select auth.uid()) AND (select public.is_owner())) WITH CHECK (user_id = (select auth.uid()) AND (select public.is_owner()));
CREATE POLICY "Owner manages sessions" ON public.sessions FOR ALL TO authenticated
  USING (user_id = (select auth.uid()) AND (select public.is_owner())) WITH CHECK (user_id = (select auth.uid()) AND (select public.is_owner()));
CREATE POLICY "Owner manages session items" ON public.session_items FOR ALL TO authenticated
  USING (user_id = (select auth.uid()) AND (select public.is_owner())) WITH CHECK (user_id = (select auth.uid()) AND (select public.is_owner()));
CREATE POLICY "Owner manages question states" ON public.question_states FOR ALL TO authenticated
  USING (user_id = (select auth.uid()) AND (select public.is_owner())) WITH CHECK (user_id = (select auth.uid()) AND (select public.is_owner()));
CREATE POLICY "Owner manages rule marks" ON public.rule_marks FOR ALL TO authenticated
  USING (user_id = (select auth.uid()) AND (select public.is_owner())) WITH CHECK (user_id = (select auth.uid()) AND (select public.is_owner()));
CREATE POLICY "Owner manages question reports" ON public.question_reports FOR ALL TO authenticated
  USING (user_id = (select auth.uid()) AND (select public.is_owner())) WITH CHECK (user_id = (select auth.uid()) AND (select public.is_owner()));