-- Add the StarterSpark Robotic Arm (v3) to the shop as "coming soon",
-- with its 6 product photos (served from public/assets/images/products/robotic-arm).
-- Safe to re-run: the product is upserted by slug and its media rows are replaced.

INSERT INTO products (slug, name, description, price_cents, is_featured, status, specs) VALUES
(
  'robotic-arm',
  'StarterSpark Robotic Arm',
  'A desk-sized robot arm you build yourself. It spins, reaches, and grabs, then folds up into a neat little stack when you are done. Two joysticks on the base let you drive it right away, no computer needed. Gear windows show the worm gears and wiring at work, so you can see exactly how every joint moves. Every part snaps or screws together with one screwdriver, and the step-by-step lessons take you from first screw to writing your own Arduino code. Available now in dark blue, with more colours on the way.',
  0,
  false,
  'coming_soon',
  '{
    "Filament Colors": "Dark Blue",
    "Microcontroller": "Arduino Nano",
    "Servos": "4x MG90S metal-gear micro servos",
    "Joints": "Base spin, shoulder, elbow, gripper",
    "Drive": "Self-locking 24:1 worm gears on shoulder and elbow",
    "Reach": "About 17 cm",
    "Folded Size": "About 12 x 12 x 13 cm",
    "Power": "USB-C, 5 V",
    "Build Time": "About 1 hour",
    "Ages": "8 to 13",
    "Skill Level": "Beginner friendly"
  }'::jsonb
)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  status = EXCLUDED.status,
  specs = EXCLUDED.specs;

DELETE FROM product_media
WHERE product_id = (SELECT id FROM products WHERE slug = 'robotic-arm')
  AND url LIKE '/assets/images/products/robotic-arm/%';

INSERT INTO product_media (product_id, type, url, filename, mime_type, alt_text, is_primary, sort_order)
SELECT p.id, 'image', m.url, m.filename, 'image/jpeg', m.alt_text, m.is_primary, m.sort_order
FROM products p
CROSS JOIN (VALUES
  ('/assets/images/products/robotic-arm/01_hero.jpg', '01_hero.jpg', 'StarterSpark Robotic Arm in dark blue and black, with its joystick base', true, 0),
  ('/assets/images/products/robotic-arm/02_folded.jpg', '02_folded.jpg', 'Robotic arm folded down into its compact stacked pose', false, 1),
  ('/assets/images/products/robotic-arm/03_reach.jpg', '03_reach.jpg', 'Robotic arm stretched out to full reach', false, 2),
  ('/assets/images/products/robotic-arm/04_joysticks.jpg', '04_joysticks.jpg', 'The two joysticks built into the base', false, 3),
  ('/assets/images/products/robotic-arm/05_claw.jpg', '05_claw.jpg', 'Close-up of the open claw', false, 4),
  ('/assets/images/products/robotic-arm/06_stick_detail.jpg', '06_stick_detail.jpg', 'Joystick and base detail', false, 5)
) AS m(url, filename, alt_text, is_primary, sort_order)
WHERE p.slug = 'robotic-arm';
