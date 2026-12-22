// 80 格全身纸娃娃。每个小物都是独立色号图，锚点和朝向不受肤色与发色影响。
(function(root){
  'use strict';
  const palette={k:'#251b2b',w:'#fff8ef',y:'#ffd56e',g:'#73bda0',p:'#ff92ac',r:'#c64867',b:'#83b7de',t:'#945743',s:'#825994',a:'#ffe3ac',d:'#45415a',l:'#c6edff'};
  const motifs={
    star:'...y.../...w.../..ywy../ywwwwwy/..ywy../...w.../...y...',
    heart:'.pp.pp./pwppppp/ppppppr/.ppppr./..ppr../...r...',
    bow:'ppp.....ppp/pwppp.pppwp/prrppwppprp/rppprprpppr/ppppprppppp/..rp...pr../.rp.....pr.',
    flower:'...www.../..wwww.../wwwwwwww./wwwyyywww/.wwyyyww./..wwwwww./.www.wwg./..g...gg.',
    crescent:'...yyy../..yw..../.yw...../yw....../ya....../ya....wy/.ya..ay./..yyyy..',
    crown:'.....y...../y...ywy...y/yy..yyy..yy/ywyyyyyyywy/.yyyrwryyy./.tyyyyyyyt./.yyyyyyyyy.',
    horn:'....p./...pp./..pwp./.pwwpp/pppprr/rrrrr.',
    tiara:'...y.../...y.../.yygyy./ywggggy/yygwgyy/.tyyyt./yytttyy',
    cat:'p...../pp..../pwp.../pwwp../pwwpp./rrrrrp',
    bunny:'.ww./wppw/wppw/wppw/wppw/.ww./.pr.',
    headphone:'..ddd./.dkkdd/dkppkd/dkwpkd/dkppkd/dkppkd/.dkkdd/..ddd.',
    wand:'.....y...../....ywy..../.yyywwwyyy./..ywwwwwy../...ywwwy.../..ywy.ywy../..yy.p.yy../.....p...../.....w...../.....p...../.....w...../.....p...../.....r...../.....r.....',
    milk:'.......r./......r../.ttttttt./wwwwwwwww/ppwpwpppp/.pwppppr./.pwppppr./.pwpkkpp./.kkppkrp./.rrrrrrr.',
    bear:'.ttt...ttt./tattatatatt/.ttttttttt./.ttktttktt./.tttawatt../..tttkttt../tttrrrrttt./.tttaaattt./..ttaaatt../.ttt...ttt.',
    game:'..ddddddd../.dwwwwwwwd./ddbbbbbwbdd/dwkwwwrwwpd/dkkkwwwwprd/dwkwwwrwwwd/ddddddddddd',
    glow:'....y..../...ywy.../..ywwwy../yyywwwyyy/.ywwwwwy./..ywwwy../..yy.yy../.yy...yy.',
    baton:'...ppp.../..pwwwp../..pwpwp../..pwpwp../..pwpwp../..pwpwp../..pwwwp../..rrrrr../....w..../....p..../....p..../....r....',
    flowers:'..ww...pp../.wyw.ppyp../..wwyypppw./ggppwywwwyw/.gpypwwggw./..gppgggg../..awwwwwa../...awwwa.../...rrrrr.../....aaa....',
    coffee:'...d..../...d..../.ddddddd/kkkkkkkk/.twttttd/.twaaaad/.twggggd/.twggggd/.twttttd/.ddddddd',
    instant:'..ggggg..yy../.gwwwwwggwwg./ggggggggggggg/gwwwwwwwwwwwg/gwwdddddwwypg/gwdklbbkdwprg/gwdkblbkdwwwg/ggdkbbbkdgggg/.ggdddddgggg./..ggkkkkkgg../....wwwww..../....wpppw..../....wwwww....',
    camera:'...ddd..yy./dddwwddddd./wwwwwwwwwww/dkkddkkkddd/dddkblbkddd/dddkbbdkddd/ddddkkkdddd/.ddddddddd.',
    guitar:'......yyy/......kty/......tk./.....tk../.....tk../....tk.../...rtkr../..rwwrr../..rkwr.../.rwwrrr../rrwddrr../rrwwrrr../.rrrrr...',
    ball:'...ktkk.../..tykyyt../.ykkykyyt./tyyykykktt/tkkkyyyykt/tyyykyykkk/.tyykykkt./..ttkkkt../...tttt...',
    board:'..ppp../.pwwwp./.pwppp./.ppyypr/.ppyyp./.pbbbp./.pbbbp./.ppyypr/.ppyypr/.pwppp./.pwwwp./..ppp..',
    book:'sssssssss/syyyyyyys/syswwwsys/syswywsys/sywwywwys/syswywsys/syswwwsys/syyyyyyys/srrrrrrrs/swwwwwwws/sssssssss',
    cake:'....g..../...prr.../..wrrrw../.wwwwwww./wwppwppww/wpppppppw/waaaaaaaw/wrrrrrrrw/aaaaaaaaa/ddddddddd',
    stick:'..bbb../.blllb./.blwlb./.blwlb./.blwlb./.blwlb./.blwlb./.blllb./..ddd../..www../..ddd../..ddd..'
  };
  const items=['','wand','milk','bear','game','glow','baton','flowers','coffee','camera','guitar','ball','board','book','cake','stick','instant'];
  const sprites={};
  for(const [id,raw] of Object.entries(motifs)) {
    const cells=[];
    raw.split('/').forEach((row,y)=>[...row].forEach((key,x)=>{if(palette[key])cells.push([x,y,palette[key]])}));
    sprites[id]=cells;
  }
  // 服装轮廓、领型、印花、下装按原有衣橱编号排列。
  const looks=[
    'sailor bow skirt','puff lace frill','hood pocket wide','blazer tie plaid','cape star skirt','apron lace frill',
    'jacket zip stripe','robe flower skirt','bib strap wide','puff moon wide','jacket belt slim','shirt tie slim',
    'vest zip cargo','tee sport stripe','coat belt slim','blazer crown skirt','vest tie plaid','jacket stud slim',
    'puff heart frill','robe belt slim','hood space cargo','shirt flower shorts','knit button wide','blazer flower skirt',
    'jacket sport wide','tee print wide','jacket pocket cargo','coat button skirt','robe button skirt','hood zip cargo',
    'cape lace frill','bib heart frill','coat cross slim','sailor tie plaid','knit scarf wide','cape tie plaid',
    'puff bow skirt', 'robe tie wide', 'cape flower skirt', 'apron heart skirt', 'puff star skirt', 'tee belt stripe',
    'jacket strap cargo', 'coat strap slim', 'jacket belt cargo', 'hood lace wide', 'robe cross skirt', 'knit star wide',
    'cape flower frill', 'coat tie cargo', 'vest stud shorts', 'apron pocket wide', 'vest cross cargo', 'cape heart frill',
    'jacket sport stripe', 'vest lace skirt', 'shirt space shorts', 'puff heart skirt', 'robe scarf wide', 'robe moon frill'
  ].map(v=>v.split(' '));
  root.SeleneDollParts={sprites,items,looks};
})(window);
