alter policy "products: public read" on public.products
using (
  is_available
  or is_coming_soon
  or exists (
    select 1 from public.user_library ul
    where ul.user_id = auth.uid() and ul.product_id = products.id
  )
);
