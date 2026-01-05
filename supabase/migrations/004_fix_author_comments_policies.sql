-- Add missing UPDATE and DELETE policies for author_comments
CREATE POLICY "Anyone can update author comments" ON author_comments
  FOR UPDATE USING (true);

CREATE POLICY "Anyone can delete author comments" ON author_comments
  FOR DELETE USING (true);
