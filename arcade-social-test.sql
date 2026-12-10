-- Run only inside a rollback transaction on a test database.
do $$
declare u1 uuid:=gen_random_uuid(); u2 uuid:=gen_random_uuid(); u3 uuid:=gen_random_uuid(); x jsonb; mid uuid; invite text; denied boolean; i int;
begin
 insert into auth.users(id) values(u1),(u2),(u3);
 perform set_config('request.jwt.claim.sub',u1::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',u1,'role','authenticated')::text,true);
 x:=public.boer_arcade_social('shop');if (x->>'coins')::int<>100 then raise exception 'starter coins';end if;
 x:=public.boer_arcade_social('daily');if (x->>'coins')::int<>150 then raise exception 'daily claim';end if;
 x:=public.boer_arcade_social('daily');if (x->>'coins')::int<>150 then raise exception 'duplicate daily';end if;
 x:=public.boer_arcade_social('buy','{"item":"ocean","price":0}');if (x->>'coins')::int<>50 then raise exception 'server price';end if;
 x:=public.boer_arcade_social('buy','{"item":"ocean"}');if (x->>'coins')::int<>50 then raise exception 'double purchase';end if;
 x:=public.boer_arcade_social('equip','{"item":"ocean"}');if x->>'theme'<>'ocean' then raise exception 'equip';end if;
 denied:=false;begin perform public.boer_arcade_social('equip','{"item":"gold"}');exception when others then denied:=true;end;if not denied then raise exception 'unowned equip';end if;
 denied:=false;begin perform public.boer_arcade_social('buy','{"item":"gold"}');exception when others then denied:=true;end;if not denied then raise exception 'negative wallet';end if;
 x:=public.boer_arcade_social('friend_code');invite:=x->>'code';
 x:=public.boer_arcade_social('queue','{"game":"classic"}');if not (x->>'waiting')::boolean then raise exception 'queue';end if;
 perform set_config('request.jwt.claim.sub',u2::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',u2,'role','authenticated')::text,true);
 x:=public.boer_arcade_social('shop');if (x->>'coins')::int<>100 or x->>'theme'<>'violet' then raise exception 'wallet isolation';end if;
 x:=public.boer_arcade_social('friend_accept',jsonb_build_object('code',invite));
 x:=public.boer_arcade_social('friends');if jsonb_array_length(x)<>1 then raise exception 'friend relationship';end if;
 x:=public.boer_arcade_social('queue','{"game":"classic"}');mid:=(x->'match'->>'id')::uuid;
 denied:=false;begin perform public.boer_arcade_social('move',jsonb_build_object('id',mid,'rev',0,'index',0));exception when others then denied:=true;end;if not denied then raise exception 'out of turn';end if;
 perform set_config('request.jwt.claim.sub',u3::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',u3,'role','authenticated')::text,true);
 denied:=false;begin perform public.boer_arcade_social('status',jsonb_build_object('id',mid));exception when others then denied:=true;end;if not denied then raise exception 'match isolation';end if;
 for i in 0..4 loop
  perform set_config('request.jwt.claim.sub',case when i%2=0 then u1::text else u2::text end,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',case when i%2=0 then u1 else u2 end,'role','authenticated')::text,true);
  x:=public.boer_arcade_social('move',jsonb_build_object('id',mid,'rev',i,'index',(array[0,3,1,4,2])[i+1]));
 end loop;
 if (x->'match'->>'winner')::int<>1 then raise exception 'winner';end if;
 if (select rating from arcade_social.ratings where uid=u1 and game='classic')<>1012 then raise exception 'rating';end if;
 if (select rating from arcade_social.ratings where uid=u2 and game='classic')<>988 then raise exception 'rating loss';end if;
 x:=public.boer_arcade_social('history');if jsonb_array_length(x)<>1 then raise exception 'history';end if;
 if has_table_privilege('authenticated','arcade_social.profiles','SELECT') or has_function_privilege('anon','public.boer_arcade_social(text,jsonb)','EXECUTE') then raise exception 'privacy grants';end if;
 perform set_config('request.jwt.claim.sub',u1::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',u1,'role','authenticated')::text,true);
 perform public.boer_arcade_social('queue','{"game":"connect"}');
 perform set_config('request.jwt.claim.sub',u2::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',u2,'role','authenticated')::text,true);
 x:=public.boer_arcade_social('queue','{"game":"connect"}');mid:=(x->'match'->>'id')::uuid;
 for i in 0..6 loop
  perform set_config('request.jwt.claim.sub',case when i%2=0 then u1::text else u2::text end,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',case when i%2=0 then u1 else u2 end,'role','authenticated')::text,true);
  x:=public.boer_arcade_social('move',jsonb_build_object('id',mid,'rev',i,'index',i%2));
 end loop;
 if (x->'match'->>'winner')::int<>1 then raise exception 'connect winner';end if;
end $$;
select 'All wallet, daily, shop, friends, isolation, ranked rules and history assertions passed' as verification;
