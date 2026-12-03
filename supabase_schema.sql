-- ============================================================================
-- SCHEMA BASIS DATA SUPABASE (PostgreSQL) — SLA NUSRA HUB
-- Jalankan seluruh isi file ini sekali di Supabase Dashboard -> SQL Editor.
-- Mencakup: 3 tabel bersih (profiles, applicants, posts) + Row Level Security
-- sesuai pembatasan peran Bab 4.1 + fungsi Cek Status yang aman privasi.
-- ============================================================================

-- 1. Tabel PROFILES (Peran Staf: 'tu' atau 'publikasi')
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('tu', 'publikasi')),
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Staf dapat membaca profil sendiri"
  on public.profiles for select
  using (auth.uid() = id);

-- 2. Tabel APPLICANTS (Pendaftar PPDB Online)
create table if not exists public.applicants (
  id uuid primary key default gen_random_uuid(),
  registration_number text unique not null,
  academic_year text not null default '2027/2028',
  jenjang text not null check (jenjang in ('SMP', 'SMA', 'SMK')),
  jurusan text default '-',
  boarding_option text default 'Asrama',
  full_name text not null,
  birth_place text not null,
  birth_date date not null,
  gender text not null,
  origin_school text not null,
  parent_name text not null,
  parent_phone text not null,
  parent_job text default '-',
  address text not null,
  documents jsonb default '{}'::jsonb,
  status text not null default 'Data Diterima'
    check (status in ('Data Diterima', 'Perlu Perbaikan', 'Terverifikasi')),
  admin_note text default 'Data pendaftaran telah masuk ke sistem dan sedang menunggu pemeriksaan staf Tata Usaha.',
  created_at timestamptz default now()
);

-- Pastikan kolom academic_year juga ditambahkan pada database yang sudah terlanjur dibuat
alter table public.applicants
  add column if not exists academic_year text not null default '2027/2028';

alter table public.applicants enable row level security;

-- Calon murid / orang tua boleh mengirim pendaftaran tanpa login
create policy "Publik boleh mendaftar PPDB"
  on public.applicants for insert
  with check (true);

-- HANYA akun dengan peran 'tu' yang boleh melihat data lengkap & memverifikasi berkas
create policy "Hanya staf TU boleh melihat data pendaftar"
  on public.applicants for select
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'tu'
    )
  );

create policy "Hanya staf TU boleh memperbarui status verifikasi"
  on public.applicants for update
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'tu'
    )
  );

-- 3. Tabel POSTS (Berita, Prestasi, Kegiatan — dikelola Tim Publikasi)
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'Berita',
  jenjang text not null default 'Umum',
  summary text not null,
  content text not null,
  image_url text default '',
  theme text default 'navy',
  author_name text default 'Tim Publikasi SLA Nusra',
  published_at timestamptz default now()
);

alter table public.posts enable row level security;

-- Semua pengunjung boleh membaca berita sekolah
create policy "Publik boleh membaca berita sekolah"
  on public.posts for select
  using (true);

-- HANYA akun dengan peran 'publikasi' yang boleh menambah, mengubah, atau menghapus berita
create policy "Hanya tim publikasi boleh menulis berita"
  on public.posts for insert
  with check (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'publikasi'
    )
  );

create policy "Hanya tim publikasi boleh mengubah berita"
  on public.posts for update
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'publikasi'
    )
  );

create policy "Hanya tim publikasi boleh menghapus berita"
  on public.posts for delete
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'publikasi'
    )
  );

-- 4. Fungsi RPC Aman Privasi untuk Cek Status (Verifikasi 2 Kunci: Nomor Pendaftaran + Tanggal Lahir)
create or replace function public.check_registration_status(
  p_reg_number text,
  p_birth_date date
)
returns table (
  registration_number text,
  full_name text,
  jenjang text,
  jurusan text,
  boarding_option text,
  status text,
  admin_note text,
  created_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    a.registration_number,
    a.full_name,
    a.jenjang,
    a.jurusan,
    a.boarding_option,
    a.status,
    a.admin_note,
    a.created_at
  from public.applicants a
  where upper(a.registration_number) = upper(trim(p_reg_number))
    and a.birth_date = p_birth_date
  limit 1;
$$;

grant execute on function public.check_registration_status(text, date) to anon, authenticated;

-- 5. Fungsi RPC untuk Unggah Ulang Dokumen saat Status = 'Perlu Perbaikan'
create or replace function public.resubmit_applicant_docs(
  p_reg_number text,
  p_documents jsonb
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.applicants
  set
    documents = coalesce(documents, '{}'::jsonb) || p_documents,
    status = 'Data Diterima',
    admin_note = 'Dokumen perbaikan telah diunggah oleh orang tua/calon murid. Menunggu pemeriksaan ulang staf TU.'
  where upper(registration_number) = upper(trim(p_reg_number))
    and status = 'Perlu Perbaikan';

  return found;
end;
$$;

grant execute on function public.resubmit_applicant_docs(text, jsonb) to anon, authenticated;

-- 6. Fungsi RPC Cegah Pendaftaran Ganda (Nama + Tanggal Lahir) tanpa membocorkan data pribadi
create or replace function public.check_duplicate_applicant(
  p_full_name text,
  p_birth_date date
)
returns table (
  registration_number text,
  full_name text,
  jenjang text,
  status text
)
language sql
security definer
set search_path = public
as $$
  select
    a.registration_number,
    a.full_name,
    a.jenjang,
    a.status
  from public.applicants a
  where lower(regexp_replace(trim(a.full_name), '\s+', ' ', 'g'))
        = lower(regexp_replace(trim(p_full_name), '\s+', ' ', 'g'))
    and a.birth_date = p_birth_date
  limit 1;
$$;

grant execute on function public.check_duplicate_applicant(text, date) to anon, authenticated;

-- 7. Tabel Pengaturan Profil & Info Sekolah (dikelola Tim Publikasi)
create table if not exists public.site_settings (
  id text primary key,
  profile jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

create policy "Publik dapat membaca profil sekolah"
  on public.site_settings for select
  to anon, authenticated
  using (true);

create policy "Hanya Tim Publikasi dapat menyimpan profil sekolah"
  on public.site_settings for insert
  to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'publikasi'
    )
  );

create policy "Hanya Tim Publikasi dapat mengubah profil sekolah"
  on public.site_settings for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'publikasi'
    )
  );

-- 8. Tabel GALERI KAMPUS (dikelola Tim Publikasi -> tampil di Beranda)
create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  tag text not null default 'Kegiatan',
  image text not null default '/images/gerbang-slanusra.jpg',
  created_at timestamptz not null default now()
);

alter table public.gallery_items enable row level security;

create policy "Publik boleh melihat galeri kampus"
  on public.gallery_items for select
  to anon, authenticated
  using (true);

create policy "Hanya Tim Publikasi boleh menambah galeri"
  on public.gallery_items for insert
  to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'publikasi'
    )
  );

create policy "Hanya Tim Publikasi boleh mengubah galeri"
  on public.gallery_items for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'publikasi'
    )
  );

create policy "Hanya Tim Publikasi boleh menghapus galeri"
  on public.gallery_items for delete
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'publikasi'
    )
  );

-- 9. Tabel EKSTRAKURIKULER & PRESTASI PER JENJANG (dikelola Tim Publikasi -> Program Jenjang)
create table if not exists public.level_extras (
  level_key text primary key check (level_key in ('smp', 'sma', 'smk')),
  extracurriculars jsonb not null default '[]'::jsonb,
  achievements jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.level_extras enable row level security;

create policy "Publik boleh membaca ekskul dan prestasi jenjang"
  on public.level_extras for select
  to anon, authenticated
  using (true);

create policy "Hanya Tim Publikasi boleh menambah ekskul dan prestasi"
  on public.level_extras for insert
  to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'publikasi'
    )
  );

create policy "Hanya Tim Publikasi boleh mengubah ekskul dan prestasi"
  on public.level_extras for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'publikasi'
    )
  );

-- 10. Isi Data Awal Berita & Galeri Asli SLA Nusra (hanya diisi jika tabel masih kosong)
insert into public.posts (title, category, jenjang, summary, content, image_url, theme, author_name, published_at)
select * from (
  values
    (
      'SMA-SMKS Advent Nusra Sukses Gelar Tes Kemampuan Akademik (TKA) 2026',
      'Berita', 'SMA',
      'Pelaksanaan Tes Kemampuan Akademik (TKA) 2026 bagi siswa SMA dan SMK Advent Nusra berjalan tertib dan lancar untuk memetakan kesiapan akademik siswa.',
      'SMA dan SMKS Advent Nusra Noelbaki telah melaksanakan kegiatan Tes Kemampuan Akademik (TKA) 2026. Kegiatan ini bertujuan mengukur penguasaan materi sekaligus melatih kesiapan mental dan akademik siswa menjelang evaluasi akhir serta persiapan masuk perguruan tinggi dan dunia kerja.',
      '/images/news-tka.webp', 'navy', 'Tim Publikasi SLA Nusra', '2026-11-26T08:30:00Z'::timestamptz
    ),
    (
      'Tanamkan Kebersamaan, SMP-SMA-SMK Advent Nusra Gelar Perkemahan Pramuka',
      'Kegiatan', 'Umum',
      'Seluruh jenjang SMP, SMA, dan SMK SLA Nusra mengikuti perkemahan untuk menumbuhkan disiplin, kerja sama tim, dan kemandirian siswa berasrama.',
      'Kegiatan perkemahan bersama lintas jenjang SMP, SMA, dan SMK Swasta Advent Nusra berlangsung penuh semangat. Para peserta dilatih keterampilan baris-berbaris, kepemimpinan kelompok, ketangkasan, serta nilai kebersamaan khas sekolah berasrama.',
      '/images/news-pramuka.webp', 'teal', 'Tim Publikasi SLA Nusra', '2026-11-20T10:15:00Z'::timestamptz
    ),
    (
      'Uji Ketangguhan Mental dan Fisik, Peserta Perkemahan SLA Nusra Jelajah Alam',
      'Kegiatan', 'Umum',
      'Peserta perkemahan SLA Nusra menaklukkan rute penjelajahan alam untuk melatih ketahanan fisik, kekompakan regu, dan kepedulian terhadap lingkungan.',
      'Sebagai bagian dari agenda pembinaan karakter luar ruang, siswa SLA Nusra mengikuti kegiatan penjelajahan alam. Melalui tantangan medan dan pos-pos keterampilan, siswa belajar saling mendukung, mengambil keputusan cepat, dan menjaga kelestarian alam sekitar.',
      '/images/news-penjelajahan.webp', 'emerald', 'Tim Publikasi SLA Nusra', '2026-11-15T09:00:00Z'::timestamptz
    ),
    (
      'SMP Advent Nusra Raih Juara 1 Lomba Cerdas Cermat Museum (LCCM) & BOS Kinerja',
      'Prestasi', 'SMP',
      'SMP Swasta Advent Nusra 1 Kupang Tengah meraih Juara 1 LCCM serta pengakuan mutu pendidikan melalui program BOS Kinerja sekolah berprestasi.',
      'Capaian Juara 1 Lomba Cerdas Cermat Museum (LCCM) dan penetapan sebagai sekolah penerima BOS Kinerja membuktikan komitmen pembinaan akademik dan karakter di SMP Advent Nusra Noelbaki.',
      '/images/smp.jpg', 'sky', 'Tim Publikasi SLA Nusra', '2026-11-05T14:20:00Z'::timestamptz
    ),
    (
      'Pembelajaran Praktik Kejuruan SMKS Advent Nusra (TJKT, Kesehatan & Farmasi)',
      'Prestasi', 'SMK',
      'Siswa SMKS Advent Nusra mengasah kompetensi praktik laboratorium untuk siap magang, berkompetisi tingkat provinsi NTT, dan terjun ke dunia kerja.',
      'Dengan dukungan ruang praktik jaringan komputer, layanan kesehatan, dan farmasi, siswa SMKS Advent Nusra dibekali keterampilan terapan yang relevan serta aktif berpartisipasi dalam ajang kompetisi kejuruan tingkat kabupaten dan provinsi.',
      '/images/smk-tjkt.jpg', 'amber', 'Tim Publikasi SLA Nusra', '2026-11-01T11:00:00Z'::timestamptz
    )
) as v(title, category, jenjang, summary, content, image_url, theme, author_name, published_at)
where not exists (select 1 from public.posts);

insert into public.gallery_items (title, tag, image)
select * from (
  values
    ('Unit SMP Advent Nusra', 'SMP', '/images/smp.jpg'),
    ('Unit SMA Advent Nusra', 'SMA', '/images/sma.jpg'),
    ('SMK - TJKT / Jaringan', 'SMK', '/images/smk-tjkt.jpg'),
    ('SMK - Layanan Kesehatan', 'SMK', '/images/smk-kesehatan.jpg')
) as v(title, tag, image)
where not exists (select 1 from public.gallery_items);

-- ============================================================================
-- LANGKAH AKHIR SETELAH MEMBUAT 2 AKUN DI SUPABASE AUTHENTICATION -> USERS:
-- Jalankan 2 baris ini di SQL Editor (ganti email jika memakai email lain):
--
-- insert into public.profiles (id, full_name, role)
-- select id, 'Staf Tata Usaha SLA Nusra', 'tu' from auth.users where email = 'tu@slanusra.sch.id'
-- on conflict (id) do update set role = 'tu';
--
-- insert into public.profiles (id, full_name, role)
-- select id, 'Tim Publikasi SLA Nusra', 'publikasi' from auth.users where email = 'publikasi@slanusra.sch.id'
-- on conflict (id) do update set role = 'publikasi';
-- ============================================================================
