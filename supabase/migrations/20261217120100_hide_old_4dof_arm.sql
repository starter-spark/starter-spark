-- The new StarterSpark Robotic Arm (slug robotic-arm) replaces the old acrylic
-- 4DOF arm in the shop. Hide the old listing as a draft instead of deleting it,
-- so its orders, licenses and course content stay intact.
UPDATE products
SET status = 'draft', is_featured = false
WHERE slug = '4dof-arm';
