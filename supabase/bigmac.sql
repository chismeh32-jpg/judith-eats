-- Admite pedidos personalizados de la Ensalada Big Mac.
alter table judith.plan drop constraint plan_dish_check,
 add constraint plan_dish_check check (
   dish ~ '^[a-z]{2,24}$' or
   dish ~ '^(pizza|bolonesa|carbonara|fajitas|barquitos|hamburguesa|bigmac|fideos|bibimbap|gimbap|buldak|kebab|poke|lentejas)_v1_[1-9a-z][0-9a-z]{0,4}$'
 );
