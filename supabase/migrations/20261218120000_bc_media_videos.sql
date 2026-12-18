-- Allow project demo videos in the BuildCrew media bucket.
-- 50 MB is the largest single file Supabase's free plan accepts.
update storage.buckets
set allowed_mime_types = array[
      'image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif',
      'video/mp4', 'video/webm', 'video/quicktime'
    ],
    file_size_limit = 52428800
where id = 'bc-media';
