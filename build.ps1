# =====================================================================
#  SIP-L23  -  Dashboard data engine (so o funil SIP-L23, Alberto Pompeu)
#  Copia do motor da dash antiga (scaleagenciaaa/sip-s1-dash) com SO o L23 -> mesmos numeros.
#  Baixa as planilhas Google (gviz CSV) de CADA funil, cruza leads x
#  queries (Meta+Google), e escreve data.js (window.SIP) lido pela
#  pagina estatica (index.html).  Roda local (PS 5.1) e no GitHub
#  Actions.  Somente leitura - NAO altera nenhuma planilha.  ASCII-only
#  de proposito (PS5.1 le .ps1 como ANSI; acentos so no front app.js).
#  SEM leadscore (captacao simples).
# =====================================================================
param([ValidateSet('all')][string]$Mode='all', [string]$Only='')
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$BR = [Globalization.CultureInfo]::GetCultureInfo('pt-BR')
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

# ---- Fontes por funil (somente leitura) ----------------------------
# metaGid = aba "Queries | Meta Ads"; googleGid = aba "Queries Google".
$FUNNELS = @(
  # 01/12/2026: SIP-L23 (lancamento novo). Queries = as MESMAS do L22 (campanhas do L22 religadas, nome segue
  # "SIP-L22" nas queries); leads = planilha NOVA do L23 (tag SIP-L23). Gasto a partir de 01/12 (o L22 para em 30/11).
  # Metas (thread do Joao Kobayashi): R$ 500 mil ate 10/01/2027 - 80% Google / 20% Meta - 70% quente / 30% frio em
  # cada plataforma - 50 mil leads ORGANICOS de 02/12 a 10/01 + metas por segmento (regras em SegKeys).
  [ordered]@{ key='l23'; label='SIP-L23';
    # 02/12: campanhas renomeadas p/ SIP-L23 -> queries das abas 'Geral META' (gid 338176568) e 'Geral GOOGLE'
    # (gid 291074914) da planilha Extrator. Essas abas tem OUTROS funis (MPI, WBN...) -> campMust pega so SIP-L22*/SIP-L23*
    # (SIP-L22 = campanhas religadas em 01/12 p/ leads do L23; o L22 corta em 30/11). Abas antigas 203/204 seguem no L22.
    queriesId='17xTn-w1F3gaJqrgrQjPLqZi2Nt4x1-i0_AUhs2hz7Cc'; metaGid='338176568'; googleGid='291074914';
    campMust='^SIP-L2[23](?!\d)'
    leadsId='1yL1JDjT6Ijt4pdS9HdeX9cqCuibkAYbHu7C-Glr3z6Y';   leadsGid='339410385'
    tagMust='^SIP-L23$'
    dateFrom='2026-12-01'
    campExclude='\|\s*E3-AQC\s*\||^SIP-L2[23]_2026_E0-ONG_ALL_P2-QUENTE_YT_03-12-2026_P-QUENTE_LPV2_2$'   # 06/12: usuario pediu p/ REMOVER essa campanha inteira da dash (gasto e tudo)
    goalSpend=500000; goalDate='2027-01-10'
    goalSplit=@{ google=0.80; meta=0.20 }
    goalTemp=@{ quente=0.70; frio=0.30 }     # dentro de CADA plataforma (campanha QUENTE/RMKT = quente; resto = frio)
    leadGoal=@{ total=50000; date='2027-01-10'; start='2026-12-02'; kind='organic'    # meta geral = leads organicos (utm_medium nao pago)
      # 02/12: curva semanal do Joao (pace) -> meta do dia = perDay da semana; ideal acumulado = soma das semanas
      weeks=@(
        [ordered]@{ n=1; from='2026-12-02'; to='2026-12-08'; perDay=570;  total=4000;  note='' }
        [ordered]@{ n=2; from='2026-12-09'; to='2026-12-15'; perDay=860;  total=6000;  note='' }
        [ordered]@{ n=3; from='2026-12-16'; to='2026-12-22'; perDay=1140; total=8000;  note='' }
        [ordered]@{ n=4; from='2026-12-23'; to='2026-12-29'; perDay=930;  total=6500;  note='Natal' }
        [ordered]@{ n=5; from='2026-12-30'; to='2027-01-05'; perDay=1640; total=11500; note='virada' }
        [ordered]@{ n=6; from='2027-01-06'; to='2027-01-10'; perDay=2800; total=14000; note='reta final' }
      ) }
    # 02/12: vendas do MPI com utm_source tiktok (organico) CONTAM como leads organicos + meta propria 25 vendas/dia
    tiktokSales=@{ id='1BJ-T_Aj5oeMge667xWtX_SfGCSiibcFo7l0yLWTt_BQ'; gid='0'; perDay=25; start='2026-12-02'; end='2027-01-10' }
    segGoals=@(
      [ordered]@{ key='igbio';     label='IG link na Bio';   goal=18000 }
      [ordered]@{ key='igstories'; label='IG Stories';       goal=9600 }
      [ordered]@{ key='manychat';  label='ManyChat';         goal=5000 }
      [ordered]@{ key='youtube';   label='YouTube';          goal=4000 }
      [ordered]@{ key='wladir';    label='Instagram Wladir'; goal=1000 }
      [ordered]@{ key='igdirect';  label='IG Direct';        goal=400 }
      [ordered]@{ key='antigos';   label='Leads antigos';    goal=10000 }
      [ordered]@{ key='prosperus'; label=('Indica'+[char]0xE7+[char]0xE3+'o Prosperus'); goal=1000 }
      [ordered]@{ key='alunos';    label='Alunos inscritos'; goal=1000 }
    ) }
)
# teste local: -Only l22b,l22c roda so esses funis (o workflow chama sem -Only = todos)
if($Only){ $onlyKeys=@($Only -split ',' | ForEach-Object { $_.Trim() }); $FUNNELS=@($FUNNELS | Where-Object { $onlyKeys -contains $_.key }) }
$TAX  = 1.1385          # imposto Meta (+13,85%) aplicado no gasto do Meta
$TAXG = 1.0             # Google Ads NAO tem imposto
$AGENCY = 'agenciaup13' # e-mail interno da agencia = lead de teste
$SENT = 'SEM_RASTREIO'  # sentinela p/ lead sem atribuicao

# =====================================================================
#  HELPERS (compartilhados pelos 2 funis)
# =====================================================================
# downloads DESTA execucao: a mesma aba (id+gid ou id+nome) baixa 1x so e os funis irmaos (L22, L22-2, L22-3,
# mesmas planilhas) recebem uma copia -> todos veem o MESMO retrato da planilha, e a divisao do gasto por tag
# soma 100% (16/11: baixando separado, leads que chegavam entre um funil e outro faziam a soma passar de 100%).
$SHEETCACHE=@{}
function Get-Sheet($id,$gid,$out){
  $ck="$id|gid=$gid"
  if($SHEETCACHE.ContainsKey($ck) -and (Test-Path -LiteralPath $SHEETCACHE[$ck])){ Copy-Item -LiteralPath $SHEETCACHE[$ck] -Destination $out -Force; return }
  $url = "https://docs.google.com/spreadsheets/d/$id/gviz/tq?tqx=out:csv&gid=$gid"
  [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
  (New-Object System.Net.WebClient).DownloadFile($url,$out)
  if((Get-Item $out).Length -lt 30){ throw "Download muito pequeno: $out" }
  $SHEETCACHE[$ck]=$out
}
function Get-SheetByName($id,$name,$out){
  $ck="$id|sheet=$name"
  if($SHEETCACHE.ContainsKey($ck) -and (Test-Path -LiteralPath $SHEETCACHE[$ck])){ Copy-Item -LiteralPath $SHEETCACHE[$ck] -Destination $out -Force; return }
  $enc=[uri]::EscapeDataString($name)
  $url="https://docs.google.com/spreadsheets/d/$id/gviz/tq?tqx=out:csv&sheet=$enc"
  [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
  (New-Object System.Net.WebClient).DownloadFile($url,$out)
  $SHEETCACHE[$ck]=$out
}
function Read-Csv($path){
  $rows = New-Object System.Collections.Generic.List[object]
  try {
    Add-Type -AssemblyName Microsoft.VisualBasic -ErrorAction Stop
    $p = New-Object Microsoft.VisualBasic.FileIO.TextFieldParser($path,[System.Text.Encoding]::UTF8)
    $p.TextFieldType='Delimited'; $p.SetDelimiters(','); $p.HasFieldsEnclosedInQuotes=$true
    while(-not $p.EndOfData){ $rows.Add($p.ReadFields()) }
    $p.Close(); return $rows
  } catch {
    # Fallback portatil (Linux/pwsh): gviz aspa todo campo; assume sem newline embutido na celula.
    $lines = [IO.File]::ReadAllLines($path,[System.Text.Encoding]::UTF8)
    foreach($ln in $lines){
      if($ln.Length -eq 0){ continue }
      $fields = New-Object System.Collections.Generic.List[string]
      $sb = New-Object Text.StringBuilder; $inq=$false; $i=0
      while($i -lt $ln.Length){
        $ch=$ln[$i]
        if($inq){
          if($ch -eq '"'){ if($i+1 -lt $ln.Length -and $ln[$i+1] -eq '"'){ [void]$sb.Append('"'); $i++ } else { $inq=$false } }
          else { [void]$sb.Append($ch) }
        } else {
          if($ch -eq '"'){ $inq=$true }
          elseif($ch -eq ','){ $fields.Add($sb.ToString()); [void]$sb.Clear() }
          else { [void]$sb.Append($ch) }
        }
        $i++
      }
      $fields.Add($sb.ToString())
      $rows.Add($fields.ToArray())
    }
    return $rows
  }
}
# linhas de DADOS de um CSV ja lido (sem o header). Guarda o caso de so ter header
# (Count<=1) -> senao `$x[1..0]` vira range reverso @(1,0) e devolve lixo (header+$null).
function CsvRows($arr){ if($arr.Count -gt 1){ return @($arr[1..($arr.Count-1)]) } else { return @() } }
function Norm($s){ if($null -eq $s){return ''}; return ($s -replace [char]0x200b,'').Trim() }
function MoneyBR($s){ $s=Norm $s; if($s -eq ''){return 0.0}; return [double]($s -replace '\.','' -replace ',','.') }
function ToInt($s){ $s=Norm $s; if($s -eq ''){return 0}; $v=($s -replace '\.','' -replace ',','.'); if($v -notmatch '^-?\d'){return 0}; return [int][double]$v }
function Deaccent($s){ if($null -eq $s){return ''}; $s=$s.Normalize([Text.NormalizationForm]::FormD); $sb=New-Object Text.StringBuilder
  foreach($c in $s.ToCharArray()){ if([Globalization.CharUnicodeInfo]::GetUnicodeCategory($c) -ne [Globalization.UnicodeCategory]::NonSpacingMark){ [void]$sb.Append($c) } }
  return $sb.ToString().ToLower().Trim() }
function HdrLike($hdr,$frag){ for($i=0;$i -lt $hdr.Count;$i++){ if((Deaccent $hdr[$i]) -like $frag){ return $i } }; return -1 }
function TitleFirst($s){ $s=(Norm $s) -replace '\s+',' '; if($s -eq ''){return ''}; return $s.Substring(0,1).ToUpper()+$s.Substring(1) }
# nome da landing page (coluna 'page' do lead): tira barra final e vazio -> '(sem pagina)'
function NormPage($s){ $p=Norm $s; if($p -ne ''){ $p=$p.TrimEnd('/') }; if($p -eq ''){ return '(sem pagina)' }; return $p }
# pagina real dominante de um mapa de votos {pagina: contagem}; ignora '(sem pagina)'; '' se nao houver pagina real
function DominantPage($votes){ if($null -eq $votes){ return '' }
  $best=''; $bc=0
  foreach($pg in $votes.Keys){ if($pg -eq '(sem pagina)'){ continue }; $c=$votes[$pg]; if($c -gt $bc){ $bc=$c; $best=$pg } }
  return $best }
# dd/mm/yyyy (ou dd-mm-yyyy) -> yyyy-mm-dd
function LeadDate($s){ $s=Norm $s; if($s -match '^(\d{1,2})[-/](\d{1,2})[-/](\d{4})'){ return ('{0}-{1:d2}-{2:d2}' -f $Matches[3],[int]$Matches[2],[int]$Matches[1]) }; return '' }
# ISO createdAt (2026-08-04T..) -> yyyy-mm-dd  (fallback quando 'date' vazio)
function IsoDate($s){ $s=Norm $s; if($s -match '^(\d{4})-(\d{2})-(\d{2})'){ return ("{0}-{1}-{2}" -f $Matches[1],$Matches[2],$Matches[3]) }; return '' }
# lead pago? = utm_medium de trafego pago (ou source facebook-ads)
function IsPaid($src,$med){ $m=Deaccent $med; $s=Deaccent $src
  if($m -match 'pago' -or $m -match 'cpc' -or $m -match 'paid' -or $m -match 'ppc'){ return $true }
  if($s -eq 'facebook-ads' -or $s -eq 'fb-ads'){ return $true }
  return $false }
# WhatsApp por utm_campaign (L21): a mesma fonte "whatsapp" traz DOIS publicos distintos,
# marcados na coluna utm_campaign -> 'alunos' (aluno/base nova) vs 'leads-antigos' (base antiga).
# Split so acontece nesses valores; qualquer outro utm_campaign (ou vazio) fica 'WhatsApp' puro,
# entao o S1 (que nao usa esses campaigns) nao muda. Regra pedida p/ o L21 (08/09/2026).
function WaKind($camp){ $c=Deaccent ([string]$camp)
  if($c -eq 'alunos' -or $c -eq 'aluno'){ return 'WhatsApp '+[char]0xB7+' alunos' }
  if($c -eq 'leads-antigos' -or $c -eq 'leads antigos'){ return 'WhatsApp '+[char]0xB7+' leads antigos' }
  return 'WhatsApp' }
# canal/fonte de origem (rotulo p/ o breakdown de fontes). ASCII-only (front prettifica).
# utm_source VAZIA = TikTok: o pixel do TikTok nao popula utm (confirmado 08/2026 - 100%
# dos leads sem utm caem na landing do funil). Nao afeta atribuicao (essa usa utm_campaign).
function Channel($src,$camp){ $s=Deaccent $src
  if($s -eq ''){ return 'TikTok' }
  if($s -eq 'facebook-ads' -or $s -eq 'fb-ads' -or $s -eq 'facebook' -or $s -eq 'fb'){ return 'Facebook Ads' }
  if($s -like 'google*'){ return 'Google Ads' }
  # instagram-<perfil> (ex.: instagram-wladir) = Instagram de OUTRO perfil -> fonte propria "Instagram · Wladir"
  if($s -like 'instagram-?*'){ return 'Instagram '+[char]0xB7+' '+(TitleFirst ($s.Substring(10))) }
  if($s -like 'instagram*' -or $s -eq 'ig'){ return 'Instagram' }
  if($s -eq 'youtube' -or $s -eq 'yt'){ return 'YouTube' }
  if($s -like 'tiktok*'){ return 'TikTok' }
  if($s -eq 'manychat'){ return 'ManyChat' }
  if($s -eq 'whatsapp' -or $s -eq 'wpp'){ return (WaKind $camp) }
  return (TitleFirst $src) }
# detalhe da fonte p/ o painel "Fontes de leads" (onde dentro da rede: bio/stories/direct, chat da live,
# grupo...): utm_term, senao utm_content. So p/ fontes NAO pagas (pago tem detalhe nas abas de otimizacao).
function SrcSub($chan,$term,$cont){
  if($chan -eq 'Facebook Ads' -or $chan -eq 'Google Ads'){ return '' }
  $t=([string]$term).Trim().ToLower(); if($t -ne ''){ return $t }
  $c=([string]$cont).Trim().ToLower(); if($c -ne ''){ return $c }
  return '(sem detalhe)' }
# SEGMENTOS de lead p/ as metas por segmento (definicao do time L22, 19/10/2026). Devolve as chaves que o lead conta:
#  instagram = utm_source instagram (perfil principal) c/ utm_term bio ou stories (instagram-<perfil> NAO conta)
#  igdirect  = utm_source instagram c/ utm_term direct (meta propria, add 20/10)
#  manychat  = utm_source manychat  ·  youtube = utm_source youtube
#  alunos    = utm_source alunos  +  TRAFEGO (Facebook/Google Ads) que caiu na pagina de alunos (/l22-alunos)
#  antigos   = utm_source whatsapp (grupos de leads antigos) - o time confirmou que NAO inclui trafego
#  _antigosAds = so informativo: trafego p/ a pagina de leads antigos (fora da meta "Leads antigos")
function SegKeys($src,$term,$page){ $s=Deaccent $src; $t=Deaccent $term; $p=Deaccent $page; $k=@()
  $isAd = ($s -like 'facebook*' -or $s -eq 'fb-ads' -or $s -eq 'fb' -or $s -like 'google*')
  if($s -eq 'instagram' -and ($t -eq 'bio' -or $t -eq 'stories')){ $k+='instagram' }
  if($s -eq 'instagram' -and $t -eq 'direct'){ $k+='igdirect' }
  if($s -eq 'manychat'){ $k+='manychat' }
  if($s -eq 'youtube' -or $s -eq 'yt'){ $k+='youtube' }
  if($s -eq 'alunos' -or ($isAd -and $p -match 'alunos')){ $k+='alunos' }
  if($s -eq 'whatsapp' -or $s -eq 'wpp'){ $k+='antigos' }
  if($isAd -and $p -match 'leads-?antigos'){ $k+='_antigosAds' }
  # L23 (01/12/2026, metas do Joao): bio e stories com meta SEPARADA, Instagram Wladir e Indicacao Prosperus
  if($s -eq 'instagram' -and $t -eq 'bio'){ $k+='igbio' }
  if($s -eq 'instagram' -and $t -eq 'stories'){ $k+='igstories' }
  if($s -like 'instagram-wladir*'){ $k+='wladir' }
  if($s -like 'indicaprosperus*' -or $s -like 'indica-prosperus*'){ $k+='prosperus' }
  return ,$k }
function BumpSub($h,$a,$b){ if($null -eq $b -or $b -eq ''){return}; if(-not $h.ContainsKey($a)){ $h[$a]=@{} }; Bump $h[$a] $b }
function SubArr($h){ $out=@(); foreach($k in $h.Keys){ $out+=[pscustomobject]@{label=[string]$k; subs=(DistArr $h[$k])} }; return ,@($out) }
# --- utm_campaign p/ o filtro da aba Perfil ---
# Em query string o caractere '+' vale ESPACO, entao "PUBLICO 40+" e "PUBLICO 40 " sao a
# MESMA campanha (o '+' foi decodificado como espaco em alguns links). CampKey normaliza p/
# mesclar; CampSrcLabel traduz a rede p/ Meta/Google (o resto mantem o nome da rede).
function CampKey($c){ if($null -eq $c){return ''}; return (((([string]$c) -replace '\+',' ') -replace '\s+',' ').Trim().ToLower()) }
function CampSrcLabel($rede){ if($rede -eq 'Facebook Ads'){return 'Meta'}; if($rede -eq 'Google Ads'){return 'Google'}; return [string]$rede }
# fonte GRANULAR p/ o diario por rede: separa placement do organico via utm_term (bio/direct/...).
function SourceGran($src,$med,$term,$camp){ $s=Deaccent $src; $t=Deaccent $term
  if($s -eq ''){ return 'TikTok' }
  if($s -eq 'facebook-ads' -or $s -eq 'fb-ads' -or $s -eq 'facebook' -or $s -eq 'fb'){ return 'Facebook Ads' }
  if($s -like 'google*'){ return 'Google Ads' }
  if($s -like 'instagram-?*'){ return 'Insta '+(TitleFirst ($s.Substring(10))) }
  if($s -like 'instagram*' -or $s -eq 'ig'){ if($t -eq 'bio'){return 'Insta bio'}; if($t -eq 'direct'){return 'Insta direct'}; if($t -ne ''){return 'Insta '+$t}; return 'Instagram' }
  if($s -eq 'youtube' -or $s -eq 'yt'){ return 'YouTube' }
  if($s -like 'tiktok*'){ return 'TikTok' }
  if($s -eq 'manychat'){ return 'ManyChat' }
  if($s -eq 'whatsapp' -or $s -eq 'wpp'){ return (WaKind $camp) }
  return (TitleFirst $src) }
# lead de teste: e-mail da agencia, ou source/medium = "teste*"
function IsTest($mail,$src,$med){
  if((Deaccent $mail) -like "*$AGENCY*"){ return $true }
  $s=Deaccent $src; $m=Deaccent $med
  if($s -eq 'teste' -or $s -like 'teste[-_ ]*'){ return $true }
  if($m -eq 'teste' -or $m -like 'teste[-_ ]*'){ return $true }
  return $false }

# ---- LEAD SCORING A / B / C (perfil comprador, docs Prosperus L17-L20) --
# Modelo dos 3 documentos (Protocolo de exclusao/escala, Diagnostico, Perfil):
# 53.363 respondentes, 652 compradores, conversao media 1,22%. O eixo e
# idade x CAPACIDADE FINANCEIRA. capacidade = renda >= R$5.000 OU disponivel
# >= R$500/mes. A = perseguir; C = cortar; B = miolo (nem escalar nem cortar).
#   A (perseguir): 40+ E (capacidade OU renda estavel de servidor/aposentado). Converte ~2,5% (2x media).
#   C (cortar):    abaixo de 40 E disponivel = Ate R$100/mes. Converte ~0,27% (a pior faixa).
#   B (miolo):     o resto.
function HasCap($renda,$dispon){ $r=Deaccent $renda; $d=Deaccent $dispon
  $rc = ($r -like '*5.000 e r$10*' -or $r -like '*mais de r$10*')
  $dc = ($d -like '*500 a r$1.000*' -or $d -like '*1.000 a r$5*' -or $d -like '*mais de r$5*')
  return ($rc -or $dc) }
function Age40p($v){ $a=Deaccent $v; return ($a -like '*40 a 49*' -or $a -like '*mais de 50*') }
function AgeUnder40($v){ $a=Deaccent $v; return ($a -like '*18 a 24*' -or $a -like '*25 a 30*' -or $a -like '*31 a 39*') }
function LeadClass($idade,$momento,$renda,$dispon){
  $m=Deaccent $momento; $d=Deaccent $dispon
  $estavel = ($m -like '*servidor publico*' -or $m -like '*aposent*' -or $m -like '*pensionista*')
  if( (Age40p $idade) -and ((HasCap $renda $dispon) -or $estavel) ){ return 'A' }
  if( (AgeUnder40 $idade) -and ($d -like '*ate r$100*') ){ return 'C' }
  return 'B' }
# indices de resposta p/ a aba Perfil do Lead (0-based; -1 = nao respondeu/nao mapeado)
function IdxIdade($v){ $a=Deaccent $v; if($a -like '*18 a 24*'){0}elseif($a -like '*25 a 30*'){1}elseif($a -like '*31 a 39*'){2}elseif($a -like '*40 a 49*'){3}elseif($a -like '*mais de 50*'){4}else{-1} }
function IdxMomento($v){ $a=Deaccent $v; if($a -eq ''){-1}elseif($a -like '*clt*'){0}elseif($a -like '*autonomo*' -or $a -like '*mei*'){1}elseif($a -like '*servidor publico*'){2}elseif($a -like '*nao estou trabalhando*'){3}elseif($a -like '*estudante*'){4}elseif($a -like '*aposent*' -or $a -like '*pensionista*'){5}else{6} }
function IdxRenda($v){ $a=Deaccent $v; if($a -like '*nao possuo*'){0}elseif($a -like '*menos de r$1.000*'){1}elseif($a -like '*1.000 e r$2*'){2}elseif($a -like '*2.000 e r$5*'){3}elseif($a -like '*5.000 e r$10*'){4}elseif($a -like '*mais de r$10*'){5}else{-1} }
function IdxDispon($v){ $a=Deaccent $v; if($a -like '*ate r$100*'){0}elseif($a -like '*100 a r$500*'){1}elseif($a -like '*500 a r$1.000*'){2}elseif($a -like '*1.000 a r$5*'){3}elseif($a -like '*mais de r$5*'){4}else{-1} }
function IdxInvest($v){ $a=Deaccent $v; if($a -like '*ainda nao investi*'){0}elseif($a -like '*ate r$10.000*'){1}elseif($a -like '*10.000 a r$50*'){2}elseif($a -like '*50.000 a r$100*'){3}elseif($a -like '*100.000 a r$500*'){4}elseif($a -like '*500.000 a r$1.000.000*'){5}elseif($a -like '*mais de r$1.000.000*'){6}else{-1} }
function IdxCurso($v){ $a=Deaccent $v; if($a -like '*aluno*'){2}elseif($a -like 'sim*'){1}elseif($a -like 'nao*'){0}else{-1} }
function Cell($r,$i){ if($i -ge 0 -and $r.Count -gt $i){ return $r[$i] } return '' }
function Bump($h,$k){ if($null -eq $k -or $k -eq ''){return}; if(-not $h.ContainsKey($k)){$h[$k]=0}; $h[$k]++ }
# interna um valor numa lista (p/ indices compactos no resp da aba Perfil)
function InternL($val,$list,$map){ if(-not $map.ContainsKey($val)){ $map[$val]=$list.Count; [void]$list.Add($val) }; return $map[$val] }
function DistArr($h){ $out=@(); foreach($e in ($h.GetEnumerator()|Sort-Object Value -Descending)){ if([string]$e.Key -eq ''){continue}; $out+=[pscustomobject]@{label=[string]$e.Key;n=[int]$e.Value} }; return ,@($out) }
function Sum0($arr,$p){ $s=($arr|Measure-Object $p -Sum).Sum; if($null -eq $s){return 0}; return $s }

# nomes reais das queries (p/ casar a atribuicao), por canal.
# AD_051 pode aparecer em 2 campanhas Meta -> casar por CAMPANHA+ANUNCIO (nao so anuncio)
function BuildSets($rows,$ci,$si,$ai){
  $S=@{campSet=@();campDe=@{};adDe=@{};campAdToAdset=@{};campAdsetSet=@{};campAdsets=@{}}
  foreach($r in $rows){
    if($null -eq $r -or $ci -lt 0 -or $r.Count -le $ci){ continue }
    $cn=Norm $r[$ci]; $sn= if($si -ge 0 -and $r.Count -gt $si){Norm $r[$si]}else{''}; $an= if($ai -ge 0 -and $r.Count -gt $ai){Norm $r[$ai]}else{''}
    if($cn -ne '' -and ($S.campSet -notcontains $cn)){ $S.campSet+=$cn; $S.campDe[(Deaccent $cn)]=$cn }
    if($an -ne ''){ $S.adDe[(Deaccent $an)]=$an }
    if($cn -ne '' -and $an -ne '' -and $sn -ne ''){ $S.campAdToAdset[(Deaccent $cn)+'||'+(Deaccent $an)]=$sn }
    # conjuntos VALIDOS por campanha (p/ casar o conjunto real via utm_term do lead)
    if($cn -ne '' -and $sn -ne ''){ $S.campAdsetSet[(Deaccent $cn)+'||'+(Deaccent $sn)]=$sn
      $ck=Deaccent $cn; if(-not $S.campAdsets.ContainsKey($ck)){ $S.campAdsets[$ck]=@{} }; $S.campAdsets[$ck][(Deaccent $sn)]=$sn }
  }
  return $S
}
# conjunto RENOMEADO (08/12: "20 | AUTO | ENVOLVIMENTO 180D | ..." virou "... ENVOLVIMENTO 180D isolado | ..." no Meta,
# mas o utm_term do link ficou o antigo): casa com o UNICO conjunto da campanha com a mesma qtd de blocos "|"
# em que cada bloco do utm_term e igual ou o comeco do bloco do conjunto (ou vice-versa). Ambiguo/nenhum = ''.
function FallbackAdset($campDe,$termDe,$S){
  if(-not $S.campAdsets.ContainsKey($campDe)){ return '' }
  $tb=@($termDe -split '\|' | ForEach-Object { $_.Trim() }); $hit=@()
  foreach($sd in $S.campAdsets[$campDe].Keys){ $sb=@($sd -split '\|' | ForEach-Object { $_.Trim() }); if($sb.Count -ne $tb.Count){ continue }
    $ok=$true; for($i=0; $i -lt $tb.Count; $i++){ $a=$tb[$i]; $b=$sb[$i]; if(-not ($a -eq $b -or $b.StartsWith($a+' ') -or $a.StartsWith($b+' '))){ $ok=$false; break } }
    if($ok){ $hit+=$sd } }
  if($hit.Count -eq 1){ return $S.campAdsets[$campDe][$hit[0]] }
  return ''
}
# campanha RENOMEADA (19/12: "... | BID CAP| MIX PUBLICOS | ..." virou "... | BID CAP| ALL QUENTE | ..." no Meta, mas o
# utm_campaign dos leads ficou o antigo): casa com a UNICA campanha do canal com a mesma qtd de blocos "|" e no maximo
# 1 bloco diferente (e com 6+ blocos, p/ nao casar nomes curtos). Ambiguo/nenhum = ''. Cache por canal.
$FUZZY=@{}
function FuzzyCamp($v,$S){
  $key=[string]$S.GetHashCode()+[char]31+$v; if($FUZZY.ContainsKey($key)){ return $FUZZY[$key] }
  $vb=@((Deaccent $v) -split '\|' | ForEach-Object { (($_ -replace '\+',' ') -replace '\s+',' ').Trim() }); $hit=@()
  if($vb.Count -ge 6){ foreach($c in $S.campSet){ $cb=@((Deaccent $c) -split '\|' | ForEach-Object { (($_ -replace '\+',' ') -replace '\s+',' ').Trim() }); if($cb.Count -ne $vb.Count){ continue }
    $diff=0; for($i=0; $i -lt $vb.Count; $i++){ if($vb[$i] -ne $cb[$i]){ $diff++; if($diff -gt 1){ break } } }
    if($diff -le 1){ $hit+=$c } } }
  $r = if($hit.Count -eq 1){ $hit[0] } else { '' }
  if($r -ne ''){ Write-Host ("  [fuzzy] utm_campaign '{0}' -> campanha '{1}'" -f $v,$r) }
  $FUZZY[$key]=$r; return $r
}
# atribui um lead a um canal: casa utm_campaign -> campanha do canal; utm_content -> anuncio; conjunto/adgroup derivado
function Attribute($camp,$cont,$term,$S){
  $v=Norm $camp; $cName=''
  if($v -ne ''){ if($S.campSet -contains $v){ $cName=$v } else { $dd=Deaccent $v; if($S.campDe.ContainsKey($dd)){ $cName=$S.campDe[$dd] } } }
  if($cName -eq '' -and $v -ne '' -and $v.Contains('|')){ $cName=FuzzyCamp $v $S }   # campanha RENOMEADA depois do clique (19/12)
  if($cName -eq ''){ return $null }   # nao e desse canal
  $c2=Norm $cont; $aName=$SENT; $sName=$SENT
  if($c2 -ne ''){ $add=Deaccent $c2; $aRaw= if($S.adDe.ContainsKey($add)){$S.adDe[$add]}else{''}
    $key=(Deaccent $cName)+'||'+$add
    if($aRaw -ne '' -and $S.campAdToAdset.ContainsKey($key)){ $aName=$aRaw; $sName=$S.campAdToAdset[$key] } }
  # CONJUNTO real via utm_term: tem PRIORIDADE (ex.: lookalike LL1/3/6/10% usam o MESMO
  # anuncio -> derivar por anuncio jogaria tudo num conjunto so). So sobrepoe se o utm_term
  # bater com um conjunto valido DESSA campanha.
  $t2=Norm $term
  if($t2 -ne ''){ $tk=(Deaccent $cName)+'||'+(Deaccent $t2); if($S.campAdsetSet.ContainsKey($tk)){ $sName=$S.campAdsetSet[$tk] }
    else { $fb=FallbackAdset (Deaccent $cName) (Deaccent $t2) $S; if($fb -ne ''){ $sName=$fb } } }
  return @{camp=$cName;adset=$sName;ad=$aName}
}
function NowBR(){
  foreach($tz in @('E. South America Standard Time','America/Sao_Paulo')){
    try { return [System.TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow,$tz).ToString('dd/MM/yyyy HH:mm') } catch {}
  }
  return [DateTime]::UtcNow.AddHours(-3).ToString('dd/MM/yyyy HH:mm')
}

# =====================================================================
#  BUILD-FUNNEL  ->  monta o payload de UM funil (retorna pscustomobject)
#  As funcoes GetDay/GetGrain mutam $daily/$grain locais desta funcao
#  (escopo dinamico do PowerShell: elas leem $daily/$grain do chamador).
# =====================================================================
function GetDay($ch,$d){ $k=$ch+'|'+$d; if(-not $daily.ContainsKey($k)){ $daily[$k]=[pscustomobject]@{channel=$ch;date=$d;spend=0.0;impr=0;reach=0;clicks=0;lpv=0;platLeads=0;leads=0;la=0;lb=0;lc=0;byFase=@{}} }; return $daily[$k] }
# fatia do gasto de UMA linha de anuncio p/ o funil atual na divisao entre tags irmas (ver Build-Funnel).
# Ordem: anuncio no dia -> campanha (no dia; senao o ultimo dia com lead pago dessa campanha) -> dia x canal (c/ heranca).
# Le $shareOf/$splitAd/$splitCamp/$splitCampDates do chamador (escopo dinamico, igual GetDay/GetGrain).
function SplitMul($pl,$d,$c,$s,$a){
  if(-not $shareOf.ContainsKey("$pl|$d")){ return 1.0 }   # split desligado ou data antes de splitFrom
  $ka=$pl+[char]31+$d+[char]31+$c+[char]31+$s+[char]31+$a
  if($splitAd.ContainsKey($ka)){ $v=$splitAd[$ka]; if($v[1] -gt 0){ return [double]$v[0]/$v[1] } }
  $kc=$pl+[char]31+$c
  if($splitCampDates.ContainsKey($kc)){ $best=''; foreach($x in $splitCampDates[$kc]){ if($x -le $d){ $best=$x } }
    if($best -ne ''){ $v=$splitCamp[$kc+[char]31+$best]; if($v[1] -gt 0){ return [double]$v[0]/$v[1] } } }
  return [double]$shareOf["$pl|$d"]
}
function GetGrain($ch,$d,$c,$s,$a){ $key=($ch+[char]31+$d+[char]31+$c+[char]31+$s+[char]31+$a)
  if(-not $grain.ContainsKey($key)){ $grain[$key]=[pscustomobject]@{channel=$ch;date=$d;campaign=$c;adset=$s;ad=$a;spend=0.0;impr=0;reach=0;clicks=0;lpv=0;platLeads=0;leads=0;la=0;lb=0;lc=0;byFase=@{}} }
  return $grain[$key] }
# acumula lead por FASE (tag SIP-S1/SIP-S2/...) dentro de um daily/grain
function FaseAdd($o,$tag,$field){ if($tag -eq ''){$tag='(sem tag)'}; if(-not $o.byFase.ContainsKey($tag)){ $o.byFase[$tag]=@{leads=0;la=0;lb=0;lc=0} }; $o.byFase[$tag][$field]++ }
# emite as linhas por fase de UM registro (daily ou grain).
# REGRA (turma): o GASTO/mídia vai TODO p/ a turma ATIVA da data ($active[date] = tag dominante
# nos leads do dia). Assim, quando a tag vira S3, todo o gasto daquela data em diante conta p/ S3
# (mesmo em campanhas ainda sem lead S3). Leads/Lead A continuam pela tag REAL de cada lead.
function EmitFase($rec,$active,$list,$isGrain){
  if(-not ($rec.spend -gt 0 -or $rec.leads -gt 0 -or $rec.impr -gt 0)){ return }
  $sf = if($active.ContainsKey($rec.date)){ $active[$rec.date] } else { '(sem fase)' }
  $keys=New-Object System.Collections.Generic.List[string]
  foreach($f in $rec.byFase.Keys){ if(-not $keys.Contains($f)){ [void]$keys.Add($f) } }
  if(-not $keys.Contains($sf)){ [void]$keys.Add($sf) }
  foreach($f in $keys){
    $isSp = ($f -eq $sf)
    $bf = if($rec.byFase.ContainsKey($f)){ $rec.byFase[$f] } else { @{leads=0;la=0;lb=0;lc=0} }
    if([int]$bf.leads -le 0 -and -not $isSp){ continue }   # linha vazia (sem lead e sem gasto)
    $o=[ordered]@{ channel=$rec.channel; date=$rec.date }
    if($isGrain){ $o.campaign=$rec.campaign; $o.adset=$rec.adset; $o.ad=$rec.ad }
    $o.fase=$f
    $o.spend    = $(if($isSp){[double]$rec.spend}else{0.0})
    $o.impr     = $(if($isSp){[int]$rec.impr}else{0})
    $o.reach    = $(if($isSp){[int]$rec.reach}else{0})
    $o.clicks   = $(if($isSp){[int]$rec.clicks}else{0})
    $o.lpv      = $(if($isSp){[int]$rec.lpv}else{0})
    $o.platLeads= $(if($isSp){[int]$rec.platLeads}else{0})
    $o.leads=[int]$bf.leads; $o.la=[int]$bf.la; $o.lb=[int]$bf.lb; $o.lc=[int]$bf.lc
    [void]$list.Add([pscustomobject]$o)
  }
}

# ---- GEO (28/12, Central de KPIs): local do lead pelo WhatsApp -> UF (DDD) no Brasil, ou pais pelo DDI (igual ao webinar).
$GEO_FROM = '2026-12-01'
$DDD_UF = @{}
foreach ($pair in @('11-19:SP','21,22,24:RJ','27,28:ES','31-35,37,38:MG','41-46:PR','47-49:SC','51,53,54,55:RS','61:DF','62,64:GO','63:TO','65,66:MT','67:MS','68:AC','69:RO','71,73,74,75,77:BA','79:SE','81,87:PE','82:AL','83:PB','84:RN','85,88:CE','86,89:PI','91,93,94:PA','92,97:AM','95:RR','96:AP','98,99:MA')) {
  $uf = $pair.Split(':')[1]
  foreach ($part in $pair.Split(':')[0].Split(',')) { if ($part.IndexOf('-') -ge 0) { $a = [int]$part.Split('-')[0]; $b = [int]$part.Split('-')[1]; for ($x = $a; $x -le $b; $x++) { $DDD_UF["$x"] = $uf } } else { $DDD_UF[$part] = $uf } }
}
$DDI_CC = [ordered]@{ '351' = 'PT'; '353' = 'IE'; '595' = 'PY'; '598' = 'UY'; '591' = 'BO'; '244' = 'AO'; '258' = 'MZ'; '1' = 'US'; '44' = 'GB'; '34' = 'ES'; '49' = 'DE'; '33' = 'FR'; '39' = 'IT'; '41' = 'CH'; '31' = 'NL'; '32' = 'BE'; '81' = 'JP'; '61' = 'AU'; '54' = 'AR'; '56' = 'CL'; '57' = 'CO'; '51' = 'PE'; '52' = 'MX'; '47' = 'NO'; '46' = 'SE'; '45' = 'DK'; '971' = 'AE'; '972' = 'IL' }
function GeoOf($raw) {
  $s = ([string]$raw).Trim(); $dg = $s -replace '\D', ''
  if ($dg.Length -lt 10) { return '' }
  $intl = $s.StartsWith('+') -or $s.StartsWith('00')
  if ($s.StartsWith('00')) { $dg = $dg.Substring(2) }
  if ($dg.StartsWith('55') -and ($dg.Length -eq 12 -or $dg.Length -eq 13)) { $u = $DDD_UF[$dg.Substring(2, 2)]; if ($u) { return $u } else { return '' } }
  if (-not $intl -and ($dg.Length -eq 10 -or $dg.Length -eq 11)) { $u = $DDD_UF[$dg.Substring(0, 2)]; if ($u) { return $u } else { return '' } }
  foreach ($k in $DDI_CC.Keys) { if ($dg.StartsWith($k)) { return '@' + $DDI_CC[$k] } }
  return '@XX'
}

function Build-Funnel($cfg){
  $name=$cfg.label
  Write-Host ("===== Funil {0} ({1}) =====" -f $name,$cfg.key)
  $dataDir = Join-Path $root ("data/"+$cfg.key)
  New-Item -ItemType Directory -Force -Path $dataDir | Out-Null

  # ---- download queries (Meta + Google) ----
  $qCsv=Join-Path $dataDir 'queries.csv'; $qgCsv=Join-Path $dataDir 'queries_google.csv'
  Get-Sheet $cfg.queriesId $cfg.metaGid   $qCsv
  Get-Sheet $cfg.queriesId $cfg.googleGid $qgCsv
  $q = @(Read-Csv $qCsv);  $qh=$q[0];  $qd=CsvRows $q
  $qg= @(Read-Csv $qgCsv); $qgh=$qg[0]; $qgd=CsvRows $qg
  # ---- abas Google EXTRAS (mesmas colunas do Google): concatena as linhas ----
  if($cfg.googleGids2){ foreach($xg in $cfg.googleGids2){
    $xCsv=Join-Path $dataDir ("queries_google_"+$xg+".csv"); Get-Sheet $cfg.queriesId $xg $xCsv
    $xg2=@(Read-Csv $xCsv)
    if($xg2.Count -gt 1){ $qgd += @($xg2[1..($xg2.Count-1)]); Write-Host ("  +aba Google extra gid "+$xg+": "+($xg2.Count-1)+" linhas") }
  } }

  # ---- download leads (pode estar restrito: degrada p/ funil sem leads) ----
  $ld=@(); $lh=@(); $leadsOk=$true
  try {
    $lCsv=Join-Path $dataDir 'leads.csv'; Get-Sheet $cfg.leadsId $cfg.leadsGid $lCsv
    $l = @(Read-Csv $lCsv); $lh=$l[0]; $ld=CsvRows $l
  } catch { $leadsOk=$false; Write-Host ("AVISO: planilha de leads inacessivel ("+$_.Exception.Message+")") }

  # ---- indices de coluna (META) ----
  # 2 formatos de query Meta aceitos (busca por NOME, ordem nao importa):
  #  antigo (S1/L21): Day | Campaign Name | Ad Set Name | Ad Name | Amount Spent | Impressions | Reach | Link Clicks | Leads | Landing Page Views
  #  novo (L22 desde 21/10): Campaign Name | Adset Name | Ad Name | Spend (Cost, Amount Spent) | Impressions |
  #     Action Landing Page View | Action Link Clicks | Action Omni Initiated Checkout | Date   (SEM Reach e SEM Leads do pixel)
  $Q_DAY=HdrLike $qh 'day'; if($Q_DAY -lt 0){ $Q_DAY=HdrLike $qh 'date' }
  $Q_CAMP=HdrLike $qh 'campaign name'
  $Q_SET=HdrLike $qh 'ad set name'; if($Q_SET -lt 0){ $Q_SET=HdrLike $qh 'adset name' }
  $Q_AD=HdrLike $qh 'ad name'
  $Q_SPEND=HdrLike $qh 'amount spent'; if($Q_SPEND -lt 0){ $Q_SPEND=HdrLike $qh '*amount spent*' }; if($Q_SPEND -lt 0){ $Q_SPEND=HdrLike $qh 'spend*' }
  $Q_IMP=HdrLike $qh 'impressions'
  $Q_REACH=HdrLike $qh 'reach'; if($Q_REACH -lt 0){ $Q_REACH=HdrLike $qh '*reach*' }   # opcional (formato novo nao tem)
  $Q_CLK=HdrLike $qh 'link clicks'; if($Q_CLK -lt 0){ $Q_CLK=HdrLike $qh '*link clicks*' }
  # 1o Action Landing Page View (formato novo): quando o formato novo (9 colunas) escreve por cima do antigo (10),
  # sobra uma coluna J "Landing Page Views" VELHA e DESALINHADA das linhas (05/11: 3.103 LPV num anuncio c/ 21 cliques).
  $Q_LPV=HdrLike $qh '*action landing page view*'; if($Q_LPV -lt 0){ $Q_LPV=HdrLike $qh 'landing page views' }; if($Q_LPV -lt 0){ $Q_LPV=HdrLike $qh '*landing page view*' }
  $Q_ML=HdrLike $qh 'leads'                                       # opcional: leads do pixel (formato novo nao tem)
  foreach($pat in 'action lead','action leads','action omni lead*','action *lead*'){ if($Q_ML -lt 0){ $Q_ML=HdrLike $qh $pat } }   # se adicionarem no formato novo
  foreach($pair in @(@('Day/Date',$Q_DAY),@('Campaign',$Q_CAMP),@('Ad Set/Adset',$Q_SET),@('Ad Name',$Q_AD),@('Amount Spent/Spend',$Q_SPEND),@('Impressions',$Q_IMP),@('Link Clicks',$Q_CLK))){
    if($pair[1] -lt 0){ throw ("[$name] Coluna Meta nao encontrada: "+$pair[0]) }
  }
  if($Q_REACH -lt 0 -or $Q_ML -lt 0 -or $Q_LPV -lt 0){ Write-Host ("  AVISO [$name] query Meta sem: "+((@(@('Reach',$Q_REACH),@('Leads(pixel)',$Q_ML),@('LPV',$Q_LPV)) | Where-Object { $_[1] -lt 0 } | ForEach-Object { $_[0] }) -join ', ')) }
  # ---- indices de coluna (GOOGLE: Ad Group; Cost; Clicks; Conversions; sem Reach/LPV) ----
  $G_DAY=HdrLike $qgh 'day'; $G_CAMP=HdrLike $qgh 'campaign name'; $G_SET=HdrLike $qgh 'ad group name'; $G_AD=HdrLike $qgh 'ad name'
  $G_SPEND=HdrLike $qgh '*cost*'; $G_IMP=HdrLike $qgh 'impressions'; $G_CLK=HdrLike $qgh 'clicks'; $G_CONV=HdrLike $qgh 'conversions'

  # ---- indices de coluna (LEADS) ----
  $L_DATE=-1;$L_CREATED=-1;$L_MAIL=-1;$L_USRC=-1;$L_UMED=-1;$L_UCONT=-1;$L_UTERM=-1;$L_UCAMP=-1;$L_STATE=-1;$L_CITY=-1;$L_TAG=-1;$L_PAGE=-1;$L_WA=-1
  if($leadsOk){
    $L_DATE=HdrLike $lh 'date'; $L_CREATED=HdrLike $lh 'createdat'; $L_MAIL=HdrLike $lh 'email'
    $L_USRC=HdrLike $lh 'utm_source'; $L_UMED=HdrLike $lh 'utm_medium'; $L_UCONT=HdrLike $lh 'utm_content'
    $L_UTERM=HdrLike $lh 'utm_term'; $L_UCAMP=HdrLike $lh 'utm_campaign'
    $L_STATE=HdrLike $lh 'state'; $L_CITY=HdrLike $lh 'city'; $L_TAG=HdrLike $lh 'tag'; $L_PAGE=HdrLike $lh 'page'
    $L_WA=HdrLike $lh 'whatsapp'
    if($L_MAIL -lt 0 -or $L_UCAMP -lt 0){ $leadsOk=$false; Write-Host ("AVISO: [$name] leads sem colunas esperadas (email/utm_campaign) -> funil sem leads") }
  }

  # ---- campanhas DO funil (aba compartilhada c/ outros funis, ex.: Extrator 'Geral META/GOOGLE'): campMust = regex
  #      que o nome da campanha PRECISA casar; o resto (MPI, WBN...) sai antes de tudo. ----
  $campMust = if($cfg.Contains('campMust') -and $cfg.campMust){ [string]$cfg.campMust } else { '' }
  if($campMust -ne ''){
    $nM0=$qd.Count; $nG0=$qgd.Count
    $qd  = @($qd  | Where-Object { $_.Count -gt $Q_CAMP -and (Norm $_[$Q_CAMP]) -match $campMust })
    $qgd = @($qgd | Where-Object { $_.Count -gt $G_CAMP -and (Norm (Cell $_ $G_CAMP)) -match $campMust })
    Write-Host ("  [$name] campMust '{0}': Meta {1}/{2} linha(s), Google {3}/{4} linha(s)" -f $campMust,$qd.Count,$nM0,$qgd.Count,$nG0)
  }
  # ---- campanhas FORA da captacao (ex.: L22 aquecimento/contagem regressiva "E3-AQC"): somem do gasto,
  #      CPL, metas, arvore, V2 e paginas. Ficam so na aba Aquecimento (via MCP). Regex por funil em campExclude.
  $campEx = if($cfg.Contains('campExclude') -and $cfg.campExclude){ [string]$cfg.campExclude } else { '' }
  if($campEx -ne ''){
    $exM=@($qd  | Where-Object { $_.Count -gt $Q_CAMP -and (Norm $_[$Q_CAMP]) -match $campEx })
    $exG=@($qgd | Where-Object { $_.Count -gt $G_CAMP -and (Norm $_[$G_CAMP]) -match $campEx })
    if($exM.Count -or $exG.Count){
      $exSp=0.0; foreach($r in $exM){ $exSp+=(MoneyBR (Cell $r $Q_SPEND))*$TAX }; foreach($r in $exG){ $exSp+=(MoneyBR (Cell $r $G_SPEND))*$TAXG }
      $exNames=@(@($exM | ForEach-Object { Norm $_[$Q_CAMP] }) + @($exG | ForEach-Object { Norm $_[$G_CAMP] }) | Sort-Object -Unique)
      Write-Host ("  [$name] fora da captacao (campExclude '{0}'): {1} campanha(s), {2} linha(s), R$ {3:N2} c/ imposto" -f $campEx,$exNames.Count,($exM.Count+$exG.Count),$exSp)
    }
    $qd  = @($qd  | Where-Object { -not ($_.Count -gt $Q_CAMP -and (Norm $_[$Q_CAMP]) -match $campEx) })
    $qgd = @($qgd | Where-Object { -not ($_.Count -gt $G_CAMP -and (Norm $_[$G_CAMP]) -match $campEx) })
  }
  # ---- mapas de atribuicao por canal ----
  $MS = BuildSets $qd  $Q_CAMP $Q_SET $Q_AD    # Meta
  $GS = BuildSets $qgd $G_CAMP $G_SET $G_AD    # Google
  # ---- corte de data (funil que nasce no meio de outro, ex.: SIP-L22-2 desde 09/11): linhas de anuncio,
  #      pesquisa e grupos ANTES de dateFrom ficam de fora. Corta DEPOIS do BuildSets p/ a atribuicao ser
  #      identica a do funil irmao (senao a fatia do dia da virada nao soma 100% entre os dois). ----
  $dateFrom = if($cfg.Contains('dateFrom') -and $cfg.dateFrom){ [string]$cfg.dateFrom } else { '' }
  if($dateFrom -ne ''){
    $qd  = @($qd  | Where-Object { $_.Count -gt $Q_DAY -and (Norm $_[$Q_DAY]) -ge $dateFrom })
    $qgd = @($qgd | Where-Object { $G_DAY -ge 0 -and $_.Count -gt $G_DAY -and (Norm $_[$G_DAY]) -ge $dateFrom })
    Write-Host ("  [$name] queries a partir de {0}: {1} linha(s) Meta, {2} linha(s) Google" -f $dateFrom,$qd.Count,$qgd.Count)
  }
  # ---- fim de funil (dateTo): linhas de anuncio DEPOIS de dateTo saem (01/12: L22 encerrou em 30/11; as MESMAS
  #      campanhas foram religadas p/ o SIP-L23, que tem outra planilha de leads -> sem isso o gasto contaria 2x) ----
  $dateTo = if($cfg.Contains('dateTo') -and $cfg.dateTo){ [string]$cfg.dateTo } else { '' }
  if($dateTo -ne ''){
    $qd  = @($qd  | Where-Object { $_.Count -gt $Q_DAY -and (Norm $_[$Q_DAY]) -le $dateTo })
    $qgd = @($qgd | Where-Object { $G_DAY -ge 0 -and $_.Count -gt $G_DAY -and (Norm $_[$G_DAY]) -le $dateTo })
    Write-Host ("  [$name] queries ate {0}: {1} linha(s) Meta, {2} linha(s) Google" -f $dateTo,$qd.Count,$qgd.Count)
  }

  # ---- DIVISAO DO GASTO ENTRE TAGS IRMAS (splitFamily + splitFrom; add 11/11 p/ SIP-L22 x SIP-L22-2; 16/11 + L22-3) ----
  # As MESMAS campanhas alimentam varios funis (L22, L22-2, L22-3...). A partir de splitFrom, cada linha de anuncio
  # (gasto/impr/cliques/LPV) vale a FATIA dos leads PAGOS atribuidos (so tags da familia) que tem a tag deste funil:
  # 1o no proprio anuncio naquele dia; senao na campanha (no dia, ou o ultimo dia c/ lead dela); senao no dia x canal
  # (dia sem lead herda o anterior; sem nenhum dado = 100%). 16/11: nivel anuncio/campanha porque L22-2 e L22-3
  # rodam no MESMO dia em campanhas diferentes (so dia x canal espalharia o gasto entre campanhas erradas).
  # Os funis irmaos usam as mesmas contagens -> as fatias somam 100% e o gasto total bate com a query.
  $splitFam  = if($cfg.Contains('splitFamily') -and $cfg.splitFamily){ [string]$cfg.splitFamily } else { '' }
  $splitFrom = if($cfg.Contains('splitFrom') -and $cfg.splitFrom){ [string]$cfg.splitFrom } else { '' }
  $shareOf=@{}          # "canal|data" -> fatia 0..1 (so datas >= splitFrom)
  $splitAd=@{}          # canal^data^camp^conj^anuncio -> @(leads pagos c/ a tag deste funil, leads pagos da familia)
  $splitCamp=@{}        # canal^camp^data -> idem
  $splitCampDates=@{}   # canal^camp -> datas (asc) com lead pago da familia
  if($splitFam -ne '' -and $splitFrom -ne '' -and $leadsOk -and $L_TAG -ge 0){
    $tagOwn = if($cfg.Contains('tagMust') -and $cfg.tagMust){ [string]$cfg.tagMust } else { '' }
    $shareCnt=@{}   # "canal|data" -> @(leads pagos c/ a tag deste funil, leads pagos da familia)
    $US=[string][char]31
    foreach($r in $ld){
      if($null -eq $r -or $r.Count -le $L_UCAMP -or $r.Count -le $L_TAG){ continue }
      $stg=Norm $r[$L_TAG]; if($stg -eq '' -or $stg -notmatch $splitFam){ continue }
      $sd=LeadDate $r[$L_DATE]; if($sd -eq '' -and $L_CREATED -ge 0){ $sd=IsoDate $r[$L_CREATED] }
      if($sd -eq '' -or $sd -lt $splitFrom){ continue }
      $smail=Norm $r[$L_MAIL]; $ssrc=Norm $r[$L_USRC]; $smed=Norm $r[$L_UMED]
      if($smail -eq '' -or (IsTest $smail $ssrc $smed)){ continue }
      $scamp=Norm $r[$L_UCAMP]; $scont=Norm $r[$L_UCONT]; $sterm=Norm $r[$L_UTERM]
      $spl=''; $sat=Attribute $scamp $scont $sterm $MS
      if($null -ne $sat){ $spl='meta' } else { $sat=Attribute $scamp $scont $sterm $GS; if($null -ne $sat){ $spl='google' } }
      if($spl -eq ''){ continue }
      $sown = ($tagOwn -eq '' -or $stg -match $tagOwn)
      $sk="$spl|$sd"; if(-not $shareCnt.ContainsKey($sk)){ $shareCnt[$sk]=@(0,0) }
      $shareCnt[$sk][1]++; if($sown){ $shareCnt[$sk][0]++ }
      $ska=$spl+$US+$sd+$US+$sat.camp+$US+$sat.adset+$US+$sat.ad
      if(-not $splitAd.ContainsKey($ska)){ $splitAd[$ska]=@(0,0) }; $splitAd[$ska][1]++; if($sown){ $splitAd[$ska][0]++ }
      $skc=$spl+$US+$sat.camp+$US+$sd
      if(-not $splitCamp.ContainsKey($skc)){ $splitCamp[$skc]=@(0,0) }; $splitCamp[$skc][1]++; if($sown){ $splitCamp[$skc][0]++ }
    }
    foreach($skc in @($splitCamp.Keys)){ $p3=$skc -split $US; $kk=$p3[0]+$US+$p3[1]
      if(-not $splitCampDates.ContainsKey($kk)){ $splitCampDates[$kk]=New-Object System.Collections.Generic.List[string] }
      [void]$splitCampDates[$kk].Add($p3[2]) }
    foreach($kk in @($splitCampDates.Keys)){ $splitCampDates[$kk]=@($splitCampDates[$kk] | Sort-Object) }
    # log: fatia por campanha no ultimo dia com lead (conferencia rapida)
    $lastD=@($splitCamp.Keys | ForEach-Object { ($_ -split $US)[2] } | Sort-Object)[-1]
    foreach($skc in @($splitCamp.Keys | Sort-Object)){ $p3=$skc -split $US; if($p3[2] -ne $lastD){ continue }
      Write-Host ("  [$name] fatia campanha {0} {1} {2}: {3} de {4} leads pagos" -f $p3[0],$p3[2],($p3[1] -replace '^SIP-L22_2026_E0-ONG_ALL_',''),$splitCamp[$skc][0],$splitCamp[$skc][1]) }
    $sDates=@{}
    foreach($r in $qd){ if($r.Count -gt $Q_DAY){ $x=Norm $r[$Q_DAY]; if($x -match '^\d{4}-\d{2}-\d{2}$' -and $x -ge $splitFrom){ $sDates[$x]=1 } } }
    if($G_DAY -ge 0){ foreach($r in $qgd){ if($r.Count -gt $G_DAY){ $x=Norm $r[$G_DAY]; if($x -match '^\d{4}-\d{2}-\d{2}$' -and $x -ge $splitFrom){ $sDates[$x]=1 } } } }
    foreach($sk in $shareCnt.Keys){ $sDates[($sk -split '\|')[1]]=1 }
    foreach($spl in @('meta','google')){ $slast=$null
      foreach($x in @($sDates.Keys | Sort-Object)){ $sk="$spl|$x"
        if($shareCnt.ContainsKey($sk) -and $shareCnt[$sk][1] -gt 0){ $slast=[double]$shareCnt[$sk][0]/$shareCnt[$sk][1] }
        $shareOf[$sk] = $(if($null -ne $slast){ $slast } else { 1.0 })
        $sc = if($shareCnt.ContainsKey($sk)){ "{0} de {1} leads pagos" -f $shareCnt[$sk][0],$shareCnt[$sk][1] } else { 'sem lead pago -> herda' }
        Write-Host ("  [$name] fatia do gasto {0} {1}: {2:P1} ({3})" -f $spl,$x,$shareOf[$sk],$sc) } }
  }

  # ---- estado local (mutado por GetDay/GetGrain via escopo dinamico) ----
  $daily=@{}; $grain=@{}

  # ---- META queries (gasto x imposto, com Reach/LPV) ----
  $shift = if($cfg.Contains('spendShift') -and $cfg.spendShift){ $cfg.spendShift } else { @{} }   # data do anuncio -> data onde conta
  foreach($r in $qd){ if($null -eq $r -or $r.Count -le $Q_DAY){continue}; $d=Norm $r[$Q_DAY]; if($d -notmatch '^\d{4}-\d{2}-\d{2}$'){continue}
    if($shift.ContainsKey($d)){ $d=[string]$shift[$d] }
    $sp=(MoneyBR (Cell $r $Q_SPEND))*$TAX; $im=ToInt (Cell $r $Q_IMP); $rc=ToInt (Cell $r $Q_REACH); $ck=ToInt (Cell $r $Q_CLK); $lp=ToInt (Cell $r $Q_LPV); $ml=ToInt (Cell $r $Q_ML)
    $mul=SplitMul 'meta' $d (Norm $r[$Q_CAMP]) (Norm (Cell $r $Q_SET)) (Norm (Cell $r $Q_AD)); if($mul -le 0){ continue }
    if($mul -lt 1){ $sp*=$mul; $im=[int][math]::Round($im*$mul); $rc=[int][math]::Round($rc*$mul); $ck=[int][math]::Round($ck*$mul); $lp=[int][math]::Round($lp*$mul); $ml=[int][math]::Round($ml*$mul) }
    $o=GetDay 'meta' $d; $o.spend+=$sp;$o.impr+=$im;$o.reach+=$rc;$o.clicks+=$ck;$o.lpv+=$lp;$o.platLeads+=$ml
    $g=GetGrain 'meta' $d (Norm $r[$Q_CAMP]) (Norm (Cell $r $Q_SET)) (Norm (Cell $r $Q_AD))
    $g.spend+=$sp;$g.impr+=$im;$g.reach+=$rc;$g.clicks+=$ck;$g.lpv+=$lp;$g.platLeads+=$ml }

  # ---- override PONTUAL de gasto (pedido do usuario): spendOverride=@(@{date;campaign;spend}) -> o gasto daquela
  #      campanha naquele dia vira 'spend' (valor do gerenciador, sem imposto), proporcional entre as linhas; outros dias = real ----
  $ovFac=@{}
  if($cfg.Contains('spendOverride') -and $cfg.spendOverride){ foreach($ov in $cfg.spendOverride){
    $k=[string]$ov.date+'|'+(Norm ([string]$ov.campaign)); $raw=0.0
    foreach($r in $qgd){ if($null -eq $r -or $r.Count -le $G_DAY){ continue }; if((Norm $r[$G_DAY]) -eq [string]$ov.date -and (Norm (Cell $r $G_CAMP)) -eq (Norm ([string]$ov.campaign))){ $raw+=MoneyBR (Cell $r $G_SPEND) } }
    if($raw -gt 0){ $ovFac[$k]=[double]$ov.spend/$raw; Write-Host ("  [$name] override de gasto {0} {1}: R$ {2:N2} -> R$ {3:N2}" -f $ov.date,$ov.campaign,$raw,[double]$ov.spend) }
  } }
  # ---- GOOGLE queries (gasto SEM imposto; Clicks; Conversions; sem Reach/LPV) ----
  if($G_DAY -ge 0){ foreach($r in $qgd){ if($null -eq $r -or $r.Count -le $G_DAY){ continue }
    $d=Norm $r[$G_DAY]; if($d -notmatch '^\d{4}-\d{2}-\d{2}$'){continue}
    if($shift.ContainsKey($d)){ $d=[string]$shift[$d] }
    $sp=(MoneyBR (Cell $r $G_SPEND))*$TAXG; if($ovFac.Count){ $ok2=$d+'|'+(Norm (Cell $r $G_CAMP)); if($ovFac.ContainsKey($ok2)){ $sp*=$ovFac[$ok2] } }; $im=ToInt (Cell $r $G_IMP); $ck=ToInt (Cell $r $G_CLK); $cv=ToInt (Cell $r $G_CONV)
    $mul=SplitMul 'google' $d (Norm (Cell $r $G_CAMP)) (Norm (Cell $r $G_SET)) (Norm (Cell $r $G_AD)); if($mul -le 0){ continue }
    if($mul -lt 1){ $sp*=$mul; $im=[int][math]::Round($im*$mul); $ck=[int][math]::Round($ck*$mul); $cv=[int][math]::Round($cv*$mul) }
    $o=GetDay 'google' $d; $o.spend+=$sp;$o.impr+=$im;$o.clicks+=$ck;$o.platLeads+=$cv
    $g=GetGrain 'google' $d (Norm (Cell $r $G_CAMP)) (Norm (Cell $r $G_SET)) (Norm (Cell $r $G_AD))
    $g.spend+=$sp;$g.impr+=$im;$g.clicks+=$ck;$g.platLeads+=$cv } }

  # ---- leads: filtra teste, classifica origem e atribui --------------
  $leadRows=New-Object System.Collections.Generic.List[object]
  $dState=@{}; $dCity=@{}; $dChannel=@{}; $dChSub=@{}; $leadMails=@{}; $nTest=0
  $srcDay=@{}; $paidDay=@{}; $srcTot=@{}   # diario por rede + pago/org por dia
  $leadUtm=@{}   # email -> {fonte(rede), meio(utm_medium), campanha(utm_campaign)} p/ os filtros da aba Perfil
  $adPageVotes=@{}  # chave canal|camp|adset|ad -> {page: contagem} (pra mapear anuncio->landing page via leads)
  $adsetPageVotes=@{}; $campPageVotes=@{}  # fallback: canal|camp|adset e canal|camp -> {page: contagem}
  $geoCells=@{}; $geoNames=New-Object System.Collections.Generic.List[string]; $geoNIx=@{}   # 28/12 Central de KPIs: 'd|p|ci|ai|local' -> leads (ci/ai = indice em geoNames)
  $tagMust = if($cfg.Contains('tagMust') -and $cfg.tagMust){ [string]$cfg.tagMust } else { '' }; $nForeign=0
  $segOn = [bool]($cfg.Contains('segGoals') -and $cfg.segGoals); $segDay=@{}   # leads/dia por segmento (so funis c/ segGoals)
  # diagnostico (19/12): leads PAGOS dos ultimos 2 dias sem campanha casada, e leads de outra tag -> log do Actions (so nomes de campanha)
  $dbgFrom=(Get-Date).ToUniversalTime().AddHours(-3).AddDays(-1).ToString('yyyy-MM-dd'); $dbgUnattr=@{}; $dbgForeign=@{}
  if($leadsOk){ foreach($r in $ld){
    if($null -eq $r -or $r.Count -le $L_UCAMP){ continue }
    $mail=Norm $r[$L_MAIL]
    $tag = if($L_TAG -ge 0 -and $r.Count -gt $L_TAG){ Norm $r[$L_TAG] } else { '' }
    $src=Norm $r[$L_USRC]; $med=Norm $r[$L_UMED]; $camp=Norm $r[$L_UCAMP]; $cont=Norm $r[$L_UCONT]; $term=Norm $r[$L_UTERM]
    $page = if($L_PAGE -ge 0 -and $r.Count -gt $L_PAGE){ NormPage $r[$L_PAGE] } else { '(sem pagina)' }
    if($mail -eq ''){ continue }
    if(IsTest $mail $src $med){ $nTest++; continue }
    # lead de OUTRO funil gravado nesta planilha (tag fora da familia) -> ignora (nao vira turma nem lead)
    if($tagMust -ne '' -and $tag -ne '' -and $tag -notmatch $tagMust){ $nForeign++
      $fd=LeadDate $r[$L_DATE]; if($fd -ge $dbgFrom){ Bump $dbgForeign ($tag+' | '+$camp) }; continue }
    $d=LeadDate $r[$L_DATE]; if($d -eq '' -and $L_CREATED -ge 0){ $d=IsoDate $r[$L_CREATED] }; if($d -eq ''){ $d='sem-data' }
    $paid = IsPaid $src $med
    $chan = Channel $src $camp
    $stt = if($L_STATE -ge 0 -and $r.Count -gt $L_STATE){ TitleFirst $r[$L_STATE] } else { '' }
    $cty = if($L_CITY  -ge 0 -and $r.Count -gt $L_CITY ){ TitleFirst $r[$L_CITY]  } else { '' }
    # atribuicao por CANAL: casa 1o com Meta, senao com Google, senao organico/sem rastreio
    $plat=''; $at=Attribute $camp $cont $term $MS
    if($null -ne $at){ $plat='meta' } else { $at=Attribute $camp $cont $term $GS; if($null -ne $at){ $plat='google' } }
    if($plat -eq '' -and $paid -and $d -ge $dbgFrom -and $d -ne 'sem-data'){ Bump $dbgUnattr ($src+' | '+$camp) }
    if($plat -ne ''){
      $cName=$at.camp; $sName=$at.adset; $aName=$at.ad
      if($d -ne 'sem-data'){ $o=GetDay $plat $d; $o.leads++; FaseAdd $o $tag 'leads' }
      $g=GetGrain $plat $d $cName $sName $aName; $g.leads++; FaseAdd $g $tag 'leads'
      $ak="$plat|$cName|$sName|$aName"; if(-not $adPageVotes.ContainsKey($ak)){ $adPageVotes[$ak]=@{} }
      if(-not $adPageVotes[$ak].ContainsKey($page)){ $adPageVotes[$ak][$page]=0 }; $adPageVotes[$ak][$page]++
      $sk="$plat|$cName|$sName"; if(-not $adsetPageVotes.ContainsKey($sk)){ $adsetPageVotes[$sk]=@{} }
      if(-not $adsetPageVotes[$sk].ContainsKey($page)){ $adsetPageVotes[$sk][$page]=0 }; $adsetPageVotes[$sk][$page]++
      $ck="$plat|$cName"; if(-not $campPageVotes.ContainsKey($ck)){ $campPageVotes[$ck]=@{} }
      if(-not $campPageVotes[$ck].ContainsKey($page)){ $campPageVotes[$ck][$page]=0 }; $campPageVotes[$ck][$page]++
    } else { $cName=$SENT; $sName=$SENT; $aName=$SENT }
    if($L_WA -ge 0 -and $d -ge $GEO_FROM -and $d -match '^\d{4}-\d{2}-\d{2}$'){ $gl=GeoOf (Cell $r $L_WA); if($gl -ne ''){
      if($plat -ne ''){ $gk2=@(); foreach($nm in @($cName,$aName)){ if(-not $geoNIx.ContainsKey($nm)){ $geoNIx[$nm]=$geoNames.Count; $geoNames.Add($nm) }; $gk2+=$geoNIx[$nm] }
        $gq="$d|$($plat.Substring(0,1))|$($gk2[0])|$($gk2[1])|$gl" } else { $gq="$d|o|||$gl" }
      $geoCells[$gq]=[int]$geoCells[$gq]+1 } }
    Bump $dState $stt; Bump $dCity $cty; Bump $dChannel $chan
    $sub = SrcSub $chan $term $cont; BumpSub $dChSub $chan $sub   # detalhe da fonte (bio/stories/grupo...)
    # ---- diario: leads por rede (granular) + pago/org por dia ----
    if($d -match '^\d{4}-\d{2}-\d{2}$'){
      $rede = SourceGran $src $med $term $camp
      if(-not $srcTot.ContainsKey($rede)){ $srcTot[$rede]=0 }; $srcTot[$rede]++
      if(-not $srcDay.ContainsKey($d)){ $srcDay[$d]=@{} }
      if(-not $srcDay[$d].ContainsKey($rede)){ $srcDay[$d][$rede]=0 }; $srcDay[$d][$rede]++
      if(-not $paidDay.ContainsKey($d)){ $paidDay[$d]=@{pago=0;org=0} }
      if($paid){ $paidDay[$d].pago++ } else { $paidDay[$d].org++ }
      if($segOn){ foreach($sk in (SegKeys $src $term $page)){ if(-not $segDay.ContainsKey($d)){ $segDay[$d]=@{} }; Bump $segDay[$d] $sk } }
    }
    $em=$mail.ToLower(); if($em -ne ''){ $leadMails[$em]=$true; if(-not $leadUtm.ContainsKey($em)){ $leadUtm[$em]=@{s=$chan; m=(Deaccent $med); c=$camp; t=$tag} } }
    $leadRows.Add([pscustomobject]@{date=$d;paid=$paid;channel=$chan;sub=$sub;plat=$plat;state=$stt;city=$cty;camp=$cName;adset=$sName;ad=$aName;qmail=$em;tag=$tag})
  } }

  # ===================================================================
  #  PESQUISA + GRUPOS  (aba engajamento) — mesma planilha dos leads
  # ===================================================================
  $leadsByDay=@{}; foreach($lr in $leadRows){ if($lr.date -match '^\d{4}-\d{2}-\d{2}$'){ if(-not $leadsByDay.ContainsKey($lr.date)){$leadsByDay[$lr.date]=0}; $leadsByDay[$lr.date]++ } }

  # ---- PESQUISA (respostas por pessoa; cruza por e-mail; classe A/B/C do perfil) ----
  $survTotal=0; $survDone=0; $survInc=0; $survDoneByDay=@{}; $survAllByDay=@{}; $respMails=@{}; $respProfile=@{}
  if($leadsOk){
    # abas de pesquisa (S4 caiu numa aba separada 'pesquisa_s4'); le e ACUMULA todas.
    # respProfile fica com a resposta mais recente por e-mail, entao juntar abas nao duplica.
    $surveyTabs = if($cfg.Contains('surveyTabs') -and $cfg.surveyTabs){ @($cfg.surveyTabs) } else { @('pesquisa') }
    foreach($stab in $surveyTabs){ try {
      $pCsv=Join-Path $dataDir ($stab + '.csv'); Get-SheetByName $cfg.leadsId $stab $pCsv
      $pp=@(Read-Csv $pCsv); $ph=$pp[0]; $pdRows=CsvRows $pp
      $P_MAIL=HdrLike $ph '*mail*'; $P_STATUS=HdrLike $ph 'status'; $P_DATE=HdrLike $ph 'date'
      $P_IDADE=HdrLike $ph '*idade*'; $P_MOM=HdrLike $ph '*momento profissional*'; $P_INVEST=HdrLike $ph '*ja investiu*'
      $P_RENDA=HdrLike $ph '*faixa de renda*'; $P_DISPON=HdrLike $ph '*disponivel para investir*'; $P_CURSO=HdrLike $ph '*comprou algum curso*'
      foreach($r in $pdRows){
        if($null -eq $r -or $r.Count -eq 0){ continue }
        $pm = if($P_MAIL -ge 0 -and $r.Count -gt $P_MAIL){ (Norm $r[$P_MAIL]).ToLower() } else { '' }
        $pst= if($P_STATUS -ge 0 -and $r.Count -gt $P_STATUS){ Deaccent $r[$P_STATUS] } else { '' }
        $pd = if($P_DATE -ge 0 -and $r.Count -gt $P_DATE){ LeadDate $r[$P_DATE] } else { '' }
        if($pm -eq '' -and $pst -eq '' -and $pd -eq ''){ continue }
        if($dateFrom -ne '' -and $pd -lt $dateFrom){ continue }   # funil com corte de data: so respostas a partir dele
        $done = ($pst -eq 'completed' -or $pst -eq 'complete')
        $survTotal++; if($done){ $survDone++ } elseif($pst -eq 'incomplete'){ $survInc++ }
        # SO classifica quem COMPLETOU (incompletos/em branco nao dao pra pontuar A/B/C e poluiriam)
        if($done -and $pm -ne ''){ $respMails[$pm]=$true
          $vId=Cell $r $P_IDADE; $vMo=Cell $r $P_MOM; $vRe=Cell $r $P_RENDA; $vDi=Cell $r $P_DISPON; $vIn=Cell $r $P_INVEST; $vCu=Cell $r $P_CURSO
          # mantem a resposta MAIS RECENTE por e-mail (data desc); empate -> primeira
          if(-not $respProfile.ContainsKey($pm) -or ($pd -ne '' -and $pd -gt $respProfile[$pm].date)){
            $respProfile[$pm]=@{ date=$pd; cls=(LeadClass $vId $vMo $vRe $vDi); a=(IdxIdade $vId); m=(IdxMomento $vMo); r=(IdxRenda $vRe); p=(IdxDispon $vDi); v=(IdxInvest $vIn); u=(IdxCurso $vCu) }
          }
        }
        if($pd -ne ''){ Bump $survAllByDay $pd; if($done){ Bump $survDoneByDay $pd } }
      }
    } catch { Write-Host ("AVISO: [$name] aba $stab nao lida: "+$_.Exception.Message) } }
  }
  $respLeads=0; foreach($m in $respMails.Keys){ if($leadMails.ContainsKey($m)){ $respLeads++ } }

  # ---- CLASSE A/B/C por lead atribuido: acumula por dia/grain (p/ CPL A/B/C e Acao) ----
  $totA=0;$totB=0;$totC=0; $qLeadsResp=0
  foreach($lr in $leadRows){
    $em=$lr.qmail; if($em -eq '' -or -not $respProfile.ContainsKey($em)){ continue }
    $qLeadsResp++; $cls=$respProfile[$em].cls
    if($cls -eq 'A'){$totA++}elseif($cls -eq 'C'){$totC++}else{$totB++}
    if($lr.plat -ne ''){
      $o = if($lr.date -match '^\d{4}-\d{2}-\d{2}$'){ GetDay $lr.plat $lr.date } else { $null }
      $g = GetGrain $lr.plat $lr.date $lr.camp $lr.adset $lr.ad
      $fld= if($cls -eq 'A'){'la'}elseif($cls -eq 'C'){'lc'}else{'lb'}
      if($o){ $o.$fld++; FaseAdd $o $lr.tag $fld }; $g.$fld++; FaseAdd $g $lr.tag $fld
    }
  }
  # ---- VISAO DAS PAGINAS: anuncio -> landing page (coluna 'page' dos leads, pagina dominante por anuncio)
  # e agrega o grain (gasto/LPV/leads/LeadA) por data x canal x pagina. Conversao = leads/LPV (Meta)
  # ou leads/cliques (Google) e calculada no front. ----
  # pagina real dominante por nivel; fallback anuncio -> conjunto -> campanha (recupera gasto/LPV de anuncios
  # sem lead atribuido, desde que a campanha/conjunto tenha leads apontando pra uma LP). So cai em '(sem pagina)'
  # quando NENHUM nivel tem pagina real (ex.: campanha sem nenhum lead atribuido).
  $adPage=@{};    foreach($k in $adPageVotes.Keys){    $p=DominantPage $adPageVotes[$k];    if($p -ne ''){ $adPage[$k]=$p } }
  $adsetPage=@{}; foreach($k in $adsetPageVotes.Keys){ $p=DominantPage $adsetPageVotes[$k]; if($p -ne ''){ $adsetPage[$k]=$p } }
  $campPage=@{};  foreach($k in $campPageVotes.Keys){  $p=DominantPage $campPageVotes[$k];  if($p -ne ''){ $campPage[$k]=$p } }
  $pagesMap=@{}
  foreach($g in $grain.Values){
    if(-not ($g.spend -gt 0 -or $g.leads -gt 0 -or $g.lpv -gt 0 -or $g.clicks -gt 0)){ continue }
    $akAd="$($g.channel)|$($g.campaign)|$($g.adset)|$($g.ad)"; $akSet="$($g.channel)|$($g.campaign)|$($g.adset)"; $akCamp="$($g.channel)|$($g.campaign)"
    $pg= if($adPage.ContainsKey($akAd)){ $adPage[$akAd] } elseif($adsetPage.ContainsKey($akSet)){ $adsetPage[$akSet] } elseif($campPage.ContainsKey($akCamp)){ $campPage[$akCamp] } else { '(sem pagina)' }
    $k="$($g.date)|$($g.channel)|$pg"
    if(-not $pagesMap.ContainsKey($k)){ $pagesMap[$k]=@{date=$g.date;ch=$g.channel;page=$pg;leads=0;lpv=0;spend=0.0;clicks=0;la=0;impr=0} }
    $x=$pagesMap[$k]; $x.leads+=[int]$g.leads; $x.lpv+=[int]$g.lpv; $x.spend+=[double]$g.spend; $x.clicks+=[int]$g.clicks; $x.la+=[int]$g.la; $x.impr+=[int]$g.impr }
  $pagesRows=@( $pagesMap.Values | Sort-Object date | ForEach-Object { [pscustomobject]@{ date=$_.date; ch=$_.ch; page=$_.page; leads=$_.leads; lpv=$_.lpv; spend=[math]::Round($_.spend,2); clicks=$_.clicks; la=$_.la; impr=$_.impr } } )

  # ---- FASES (tags SIP-S1/SIP-S2/... da planilha de leads) ----
  $faseKeys=@($leadRows | ForEach-Object { if($_.tag -ne ''){$_.tag}else{'(sem tag)'} } | Sort-Object -Unique)
  $faseIdxMap=@{}; for($fi2=0;$fi2 -lt $faseKeys.Count;$fi2++){ $faseIdxMap[$faseKeys[$fi2]]=$fi2 }

  # ---- canonicaliza utm_campaign p/ o filtro da aba Perfil ----
  # mescla variantes '+/espaco' (mesma campanha) por chave normalizada e escolhe p/ exibir
  # o NOME COMPLETO mais "rico" (preferindo o que tem '+', dps o mais longo) + a FONTE.
  $campCanon=@{}   # key -> @{disp; src; score}
  foreach($u in $leadUtm.Values){
    $c=[string]$u.c; if($c -eq '' -or $c -match '\{\{'){ continue }
    $full=(($c -replace '\s+',' ').Trim())
    $k=CampKey $c
    $score=$full.Length + (([regex]::Matches($full,'\+')).Count * 1000)
    if(-not $campCanon.ContainsKey($k) -or $score -gt $campCanon[$k].score){
      $campCanon[$k]=@{ disp=$full; src=(CampSrcLabel $u.s); score=$score }
    }
  }

  # respRows (todos os respondentes, p/ a aba Perfil do Lead) — JSON manual injetado via placeholder
  # linha = [date, cls, idade, mom, renda, dispon, invest, curso, fonteIdx, meioIdx, campanhaIdx, faseIdx]
  $rsb=New-Object Text.StringBuilder; [void]$rsb.Append('['); $rfirst=$true; $rA=0;$rB=0;$rC=0
  $srcL=New-Object System.Collections.Generic.List[string]; $srcMap=@{}
  $medL=New-Object System.Collections.Generic.List[string]; $medMap=@{}
  $campL=New-Object System.Collections.Generic.List[string]; $campMap=@{}
  foreach($em in $respProfile.Keys){
    $e=$respProfile[$em]
    if($e.cls -eq 'A'){$rA++}elseif($e.cls -eq 'C'){$rC++}else{$rB++}
    $u = if($leadUtm.ContainsKey($em)){ $leadUtm[$em] } else { @{s='(sem lead)';m='';c='';t='(sem tag)'} }
    $si=InternL $u.s $srcL $srcMap
    $mi=InternL $(if($u.m -eq ''){'(sem meio)'}else{$u.m}) $medL $medMap
    $cp= if($u.c -eq '' -or $u.c -match '\{\{'){ '(sem campanha)' }
         else { $k=CampKey $u.c; if($campCanon.ContainsKey($k)){ $campCanon[$k].src+' '+[char]0xB7+' '+$campCanon[$k].disp } else { (($u.c -replace '\s+',' ').Trim()) } }
    $ci=InternL $cp $campL $campMap
    $ftag= if($u.t -and $u.t -ne ''){$u.t}else{'(sem tag)'}
    $f2= if($faseIdxMap.ContainsKey($ftag)){ $faseIdxMap[$ftag] } else { -1 }
    if(-not $rfirst){ [void]$rsb.Append(',') }; $rfirst=$false
    [void]$rsb.Append('["'+$e.date+'","'+$e.cls+'",'+$e.a+','+$e.m+','+$e.r+','+$e.p+','+$e.v+','+$e.u+','+$si+','+$mi+','+$ci+','+$f2+']')
  }
  [void]$rsb.Append(']'); $respJson=$rsb.ToString()

  # ---- GRUPOS (agregado diario: Data/Entrou/Saiu) ----
  $grpIn=0; $grpOut=0; $grpInByDay=@{}; $grpOutByDay=@{}
  if($leadsOk){ try {
    $gCsv=Join-Path $dataDir 'grupos.csv'; Get-SheetByName $cfg.leadsId 'grupos' $gCsv
    $gg=@(Read-Csv $gCsv); $gh=$gg[0]; $gdRows=CsvRows $gg
    $G_DATA=HdrLike $gh 'data'; $G_IN=HdrLike $gh 'entrou'; $G_OUT=HdrLike $gh 'saiu'
    foreach($r in $gdRows){
      if($null -eq $r -or $r.Count -le $G_DATA){ continue }
      $gd=LeadDate $r[$G_DATA]; if($gd -eq ''){ continue }
      if($dateFrom -ne '' -and $gd -lt $dateFrom){ continue }
      $ein = if($G_IN  -ge 0 -and $r.Count -gt $G_IN ){ ToInt $r[$G_IN]  } else { 0 }
      $eout= if($G_OUT -ge 0 -and $r.Count -gt $G_OUT){ ToInt $r[$G_OUT] } else { 0 }
      $grpIn+=$ein; $grpOut+=$eout
      if(-not $grpInByDay.ContainsKey($gd)){ $grpInByDay[$gd]=0 }; $grpInByDay[$gd]+=$ein
      if(-not $grpOutByDay.ContainsKey($gd)){ $grpOutByDay[$gd]=0 }; $grpOutByDay[$gd]+=$eout
    }
  } catch { Write-Host ("AVISO: [$name] aba grupos nao lida: "+$_.Exception.Message) } }

  # ---- serie diaria unificada (leads x pesquisa x grupos) ----
  $engDates = New-Object System.Collections.Generic.List[string]
  foreach($k in @($leadsByDay.Keys)+@($survDoneByDay.Keys)+@($survAllByDay.Keys)+@($grpInByDay.Keys)+@($grpOutByDay.Keys)){
    if($k -match '^\d{4}-\d{2}-\d{2}$' -and ($engDates -notcontains $k)){ [void]$engDates.Add($k) }
  }
  $engByDay=@()
  foreach($k in ($engDates | Sort-Object)){
    $engByDay += [pscustomobject]@{
      date=$k
      leads   = $(if($leadsByDay.ContainsKey($k)){$leadsByDay[$k]}else{0})
      survey  = $(if($survDoneByDay.ContainsKey($k)){$survDoneByDay[$k]}else{0})
      surveyAll = $(if($survAllByDay.ContainsKey($k)){$survAllByDay[$k]}else{0})
      groupIn = $(if($grpInByDay.ContainsKey($k)){$grpInByDay[$k]}else{0})
      groupOut= $(if($grpOutByDay.ContainsKey($k)){$grpOutByDay[$k]}else{0})
    }
  }

  # ---- TURMA ATIVA POR DATA: tag dominante nos leads do dia (as tags só avançam S1->S2->S3...) ----
  $ldf=@{}
  foreach($lr in $leadRows){ if($lr.date -notmatch '^\d{4}-\d{2}-\d{2}$'){ continue }
    $tg= if($lr.tag -ne ''){ $lr.tag } else { '(sem tag)' }
    if(-not $ldf.ContainsKey($lr.date)){ $ldf[$lr.date]=@{} }
    if(-not $ldf[$lr.date].ContainsKey($tg)){ $ldf[$lr.date][$tg]=0 }; $ldf[$lr.date][$tg]++ }
  $activeFase=@{}
  foreach($dt in $ldf.Keys){ $best=''; $bc=-1
    foreach($tg in $ldf[$dt].Keys){ if($tg -eq '(sem tag)'){ continue }; if($ldf[$dt][$tg] -gt $bc){ $bc=$ldf[$dt][$tg]; $best=$tg } }
    if($best -eq ''){ $best='(sem fase)' }; $activeFase[$dt]=$best }

  # ---- arrays finais por FASE (gasto/midia -> turma ativa da data; leads/Lead A -> tag real) ----
  $dailyL=New-Object System.Collections.Generic.List[object]
  foreach($rec in $daily.Values){ EmitFase $rec $activeFase $dailyL $false }
  $dailyArr=@($dailyL | Sort-Object date)
  $grainL=New-Object System.Collections.Generic.List[object]
  foreach($rec in $grain.Values){ EmitFase $rec $activeFase $grainL $true }
  $grainArr=@($grainL | Sort-Object date)
  $dates=@($dailyArr | Where-Object { $_.date -match '^\d{4}-\d{2}-\d{2}$' } | ForEach-Object { $_.date } | Sort-Object -Unique)
  $leadDates=@($leadRows | Where-Object { $_.date -match '^\d{4}-\d{2}-\d{2}$' } | ForEach-Object { $_.date } | Sort-Object)

  # ---- diario: leads por rede (ordenado por volume) + pago/org por dia ----
  $srcOrder = @($srcTot.GetEnumerator() | Sort-Object Value -Descending | ForEach-Object { $_.Key })
  $srcDaily = @()
  foreach($dt in ($srcDay.Keys | Sort-Object)){ if($dt -notmatch '^\d{4}-\d{2}-\d{2}$'){continue}
    $vals=[ordered]@{}; foreach($lbl in $srcOrder){ if($srcDay[$dt].ContainsKey($lbl)){ $vals[$lbl]=$srcDay[$dt][$lbl] } }
    $srcDaily += [pscustomobject]@{ date=$dt; vals=[pscustomobject]$vals } }
  $paidDaily = @()
  foreach($dt in ($paidDay.Keys | Sort-Object)){ if($dt -notmatch '^\d{4}-\d{2}-\d{2}$'){continue}
    $paidDaily += [pscustomobject]@{ date=$dt; pago=[int]$paidDay[$dt].pago; org=[int]$paidDay[$dt].org } }
  $segDaily = @()
  foreach($dt in ($segDay.Keys | Sort-Object)){ $segDaily += [pscustomobject]@{ date=$dt; vals=[pscustomobject]$segDay[$dt] } }

  $paidCount=@($leadRows|Where-Object{$_.paid}).Count
  $attribCount=@($leadRows|Where-Object{$_.plat -ne ''}).Count
  $metaDaily=@($dailyArr|Where-Object{$_.channel -eq 'meta'}); $gglDaily=@($dailyArr|Where-Object{$_.channel -eq 'google'})
  $tot=[pscustomobject]@{
    spend=(Sum0 $dailyArr 'spend'); impr=(Sum0 $dailyArr 'impr'); reach=(Sum0 $dailyArr 'reach')
    clicks=(Sum0 $dailyArr 'clicks'); lpv=(Sum0 $dailyArr 'lpv'); platLeads=(Sum0 $dailyArr 'platLeads')
    leads=$leadRows.Count; paid=$paidCount; organic=($leadRows.Count-$paidCount); attributed=$attribCount; tests=$nTest
    leadsA=$totA; leadsB=$totB; leadsC=$totC; respondedLeads=$qLeadsResp
    states=(@($dState.Keys|Where-Object{$_ -ne ''}).Count); cities=(@($dCity.Keys|Where-Object{$_ -ne ''}).Count)
  }
  $byChannel=@(
    [pscustomobject]@{ch='meta';   spend=(Sum0 $metaDaily 'spend'); impr=(Sum0 $metaDaily 'impr'); clicks=(Sum0 $metaDaily 'clicks'); leads=(Sum0 $metaDaily 'leads'); la=(Sum0 $metaDaily 'la'); lb=(Sum0 $metaDaily 'lb'); lc=(Sum0 $metaDaily 'lc'); platLeads=(Sum0 $metaDaily 'platLeads')}
    [pscustomobject]@{ch='google'; spend=(Sum0 $gglDaily 'spend'); impr=(Sum0 $gglDaily 'impr'); clicks=(Sum0 $gglDaily 'clicks'); leads=(Sum0 $gglDaily 'leads'); la=(Sum0 $gglDaily 'la'); lb=(Sum0 $gglDaily 'lb'); lc=(Sum0 $gglDaily 'lc'); platLeads=(Sum0 $gglDaily 'platLeads')}
  )
  $bySource=@(
    [pscustomobject]@{src='pago';leads=$paidCount}
    [pscustomobject]@{src='organico';leads=($leadRows.Count-$paidCount)}
  )
  # ---- agregados de leads POR FASE (aba Leads · Visao Geral filtra por fase) — 1 passada ----
  $faB=@{}; foreach($fk in $faseKeys){ $faB[$fk]=@{ch=@{};cs=@{};st=@{};ct=@{};leads=0;paid=0;attr=0} }
  foreach($lr in $leadRows){ $fk= if($lr.tag -ne ''){$lr.tag}else{'(sem tag)'}; if(-not $faB.ContainsKey($fk)){ continue }; $b=$faB[$fk]
    $b.leads++; Bump $b.ch $lr.channel; BumpSub $b.cs $lr.channel $lr.sub; Bump $b.st $lr.state; Bump $b.ct $lr.city; if($lr.paid){$b.paid++}; if($lr.plat -ne ''){$b.attr++} }
  $faseAgg=@{}
  foreach($fk in $faseKeys){ $b=$faB[$fk]
    $faseAgg[$fk]=[pscustomobject]@{
      leads=$b.leads; paid=$b.paid; organic=($b.leads-$b.paid); attributed=$b.attr
      states=(@($b.st.Keys|Where-Object{$_ -ne ''}).Count)
      channels=(DistArr $b.ch); chSub=(SubArr $b.cs); geo=(DistArr $b.st); cities=(DistArr $b.ct)
    }
  }

  # ---- vendas MPI organicas do TikTok (planilha de vendas do MPI; gviz c/ query = so linhas tiktok, leve) ----
  $tiktokDaily=@(); $tiktokGoal=$null
  if($cfg.Contains('tiktokSales') -and $cfg.tiktokSales){ $tk=$cfg.tiktokSales
    try {
      $tq=[uri]::EscapeDataString("select A,E,J where lower(J) contains 'tiktok'")
      $tkCsv=Join-Path $dataDir 'tiktok_sales.csv'
      [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
      (New-Object System.Net.WebClient).DownloadFile(("https://docs.google.com/spreadsheets/d/"+$tk.id+"/gviz/tq?tqx=out:csv&gid="+$tk.gid+"&tq="+$tq),$tkCsv)
      $tkr=@(Read-Csv $tkCsv); $tkDay=@{}; $nTk=0
      for($i=1; $i -lt $tkr.Count; $i++){ $r=$tkr[$i]; if($r.Count -lt 3){ continue }
        $prod=([string]$r[0]).Trim().ToUpper()
        if($prod -ne 'MPI' -and $prod -ne 'MAPA DO PRIMEIRO INVESTIMENTO (MPI)'){ continue }   # so o MPI (sem OB/upsell/BLACK/PRO)
        $ds=([string]$r[1]).Trim(); $d=''
        if($ds -match '^(\d{2})/(\d{2})/(\d{4})'){ $d=$matches[3]+'-'+$matches[2]+'-'+$matches[1] } elseif($ds -match '^(\d{4}-\d{2}-\d{2})'){ $d=$matches[1] }
        if($d -eq '' -or $d -lt [string]$tk.start -or $d -gt [string]$tk.end){ continue }
        if(-not $tkDay.ContainsKey($d)){ $tkDay[$d]=0 }; $tkDay[$d]++; $nTk++
      }
      foreach($d in ($tkDay.Keys | Sort-Object)){ $tiktokDaily += [pscustomobject]@{ date=$d; n=[int]$tkDay[$d] } }
      $tiktokGoal=[pscustomobject]@{ perDay=[int]$tk.perDay; start=[string]$tk.start; end=[string]$tk.end; ok=$true }
      Write-Host ("  [$name] vendas MPI TikTok organico desde {0}: {1} venda(s) em {2} dia(s)" -f $tk.start,$nTk,$tkDay.Count)
    } catch {
      $tiktokGoal=[pscustomobject]@{ perDay=[int]$tk.perDay; start=[string]$tk.start; end=[string]$tk.end; ok=$false }
      Write-Host ("  AVISO [$name] vendas TikTok indisponiveis: "+$_.Exception.Message)
    }
  }

  $payload=[pscustomobject]@{
    key=$cfg.key; label=$cfg.label; funnel=$cfg.label; leadsOk=$leadsOk
    taxMultiplier=$TAX; taxGoogle=$TAXG
    goal=[pscustomobject]@{ spend=[double]$cfg.goalSpend; date=[string]$cfg.goalDate }
    goalSplit=$(if($cfg.Contains('goalSplit') -and $cfg.goalSplit){ [pscustomobject]$cfg.goalSplit }else{ $null })
    goalTemp=$(if($cfg.Contains('goalTemp') -and $cfg.goalTemp){ [pscustomobject]$cfg.goalTemp }else{ $null })
    faseGoals=$(if($cfg.Contains('faseGoals') -and $cfg.faseGoals){ [pscustomobject]$cfg.faseGoals }else{ [pscustomobject]@{} })
    dateMin=$(if($dates.Count){$dates[0]}else{''}); dateMax=$(if($dates.Count){$dates[-1]}else{''})
    leadDateMin=$(if($leadDates.Count){$leadDates[0]}else{''}); leadDateMax=$(if($leadDates.Count){$leadDates[-1]}else{''})
    totals=$tot; byChannel=@($byChannel); bySource=@($bySource)
    channels=(DistArr $dChannel); channelSub=(SubArr $dChSub); geo=(DistArr $dState); cities=(DistArr $dCity)
    fases=@($faseKeys); faseAgg=[pscustomobject]$faseAgg
    srcOrder=@($srcOrder); srcDaily=@($srcDaily); paidDaily=@($paidDaily)
    leadGoal=$(if($cfg.Contains('leadGoal') -and $cfg.leadGoal){ [pscustomobject]$cfg.leadGoal }else{ $null })
    tiktokDaily=@($tiktokDaily); tiktokGoal=$tiktokGoal
    segGoals=$(if($segOn){ @($cfg.segGoals | ForEach-Object { [pscustomobject]$_ }) }else{ @() }); segDaily=@($segDaily)
    pagesRows=@($pagesRows)
    geoLoc=[pscustomobject]@{ from=$GEO_FROM; names=@($geoNames); rows=@($geoCells.Keys | ForEach-Object { "$_|$($geoCells[$_])" }) }   # 28/12: Central de KPIs (UF pelo DDD / pais pelo DDI)

    engage=[pscustomobject]@{
      leads=$leadRows.Count
      survey=[pscustomobject]@{ total=$survTotal; completed=$survDone; incomplete=$survInc; respondents=$respProfile.Count; respondedLeads=$respLeads; distinctLeads=$leadMails.Count }
      groups=[pscustomobject]@{ entered=$grpIn; left=$grpOut; net=($grpIn-$grpOut) }
      byDay=@($engByDay)
    }
    lead=[pscustomobject]@{
      responded=$qLeadsResp; totalLeads=$leadRows.Count
      respTot=[pscustomobject]@{ A=$rA; B=$rB; C=$rC }
      ref=[pscustomobject]@{ docs='L17-L20 (Prosperus)'; respondents=53363; buyers=652; baseRate=1.22; convA=2.53; convC=0.27 }
    }
    resp='__RESP__'
    respLeg=[pscustomobject]@{ src=@($srcL); med=@($medL); camp=@($campL) }
    daily=@($dailyArr); grain=@($grainArr)
  }
  $json = $payload | ConvertTo-Json -Depth 12 -Compress
  $json = $json.Replace('"__RESP__"', $respJson)
  Write-Host ("  grain={0} leadsReais={1} pago={2} org={3} atrib={4} A/B/C={5}/{6}/{7} de {8}resp testes={9}  gasto=R$ {10}" -f `
    $grainArr.Count,$tot.leads,$tot.paid,$tot.organic,$tot.attributed,$totA,$totB,$totC,$qLeadsResp,$tot.tests,($tot.spend.ToString('N2',$BR)))
  if($nForeign -gt 0){ Write-Host ("  ignorados {0} leads de OUTRO funil (tag fora de {1})" -f $nForeign,$tagMust) }
  foreach($e in ($dbgUnattr.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 15)){ Write-Host ("  [diag] pago sem campanha casada desde {0}: {1}x  {2}" -f $dbgFrom,$e.Value,$e.Key) }
  foreach($e in ($dbgForeign.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 10)){ Write-Host ("  [diag] outra tag desde {0}: {1}x  {2}" -f $dbgFrom,$e.Value,$e.Key) }
  Write-Host ("  META:  gasto=R$ {0}  leads={1} A={2}/B={3}/C={4}  |  GOOGLE: gasto=R$ {5}  leads={6} A={7}/B={8}/C={9}  |  leadsOk={10}" -f `
    ($byChannel[0].spend.ToString('N2',$BR)),$byChannel[0].leads,$byChannel[0].la,$byChannel[0].lb,$byChannel[0].lc,($byChannel[1].spend.ToString('N2',$BR)),$byChannel[1].leads,$byChannel[1].la,$byChannel[1].lb,$byChannel[1].lc,$leadsOk)
  return $json
}

# =====================================================================
#  RUN: monta os 2 funis e escreve window.SIP
# =====================================================================
$parts = New-Object System.Collections.Generic.List[string]
$funMeta = New-Object System.Collections.Generic.List[string]
foreach($f in $FUNNELS){
  $j = Build-Funnel $f
  $parts.Add(('"'+$f.key+'":'+$j))
  $funMeta.Add(('{"key":"'+$f.key+'","label":"'+$f.label+'"}'))
}
# =====================================================================
#  CARBOON (CBN & GPN) - funil NOVO de captacao (16/12/2026). Aba propria na dash.
#  Queries: campanhas "CBN & GPN ..." (aba propria se existir; senao 'Geral META'/'Geral GOOGLE' filtradas).
#  Leads: planilha do formulario Respondi (Mentoria Individual), aba 1 (gid 0). Sem tag e sem email:
#  dedup por WhatsApp; teste = nome com teste/claude/pixel ou nome com <=2 letras.
#  UTMs em 2 formatos: por NOME (casa com a query) e por ID do Meta ({{campaign.id}}): ID -> colunas de ID
#  da query se houver; senao lead pago Meta vai p/ a campanha CBN de maior gasto no dia (conjunto/anuncio = sem rastreio).
# =====================================================================
$CBN = [ordered]@{ key='cbn'; label='Carboon (CBN & GPN)'
  queriesId='17xTn-w1F3gaJqrgrQjPLqZi2Nt4x1-i0_AUhs2hz7Cc'; metaGid='338176568'; googleGid='291074914'
  tabNames=@('Geral CBN&GPN','Geral CBN & GPN','CBN&GPN','CBN & GPN','CBN&GPN | META','CBN & GPN | META','Geral CBN')
  campMust='^\s*CBN\s*&\s*GPN'
  leadsId='1PnHlwNxsudMlEheo0qg9PCun9QWNnB-Xusr8ATBwt7s'; leadsGid='0'
  dateFrom='2026-12-15'
}
function Build-Carboon($cfg){
  Write-Host ("===== Funil {0} ({1}) =====" -f $cfg.label,$cfg.key)
  $dataDir = Join-Path $root ("data/"+$cfg.key); New-Item -ItemType Directory -Force -Path $dataDir | Out-Null
  $must=[string]$cfg.campMust
  # ---- queries Meta: aba propria (testa nomes) ou Geral META ----
  $qh=$null; $qd=@(); $qsrc=''
  foreach($tn in $cfg.tabNames){
    try { $p=Join-Path $dataDir ('q_'+($tn -replace '[^A-Za-z0-9]','_')+'.csv'); Get-SheetByName $cfg.queriesId $tn $p
      $t=@(Read-Csv $p); if($t.Count -lt 2){ continue }; $h=$t[0]; $ci=HdrLike $h 'campaign name'; if($ci -lt 0){ continue }
      $rows=@(CsvRows $t | Where-Object { $_.Count -gt $ci -and (Norm $_[$ci]) -match $must })
      if($rows.Count -gt 0){ $qh=$h; $qd=$rows; $qsrc="aba '$tn'"; break } } catch { }
  }
  if($null -eq $qh){ $p=Join-Path $dataDir 'q_meta.csv'; Get-Sheet $cfg.queriesId $cfg.metaGid $p; $t=@(Read-Csv $p); $qh=$t[0]
    $ci=HdrLike $qh 'campaign name'; $qd=@(CsvRows $t | Where-Object { $_.Count -gt $ci -and (Norm $_[$ci]) -match $must }); $qsrc="Geral META (gid $($cfg.metaGid))" }
  Write-Host ("  [cbn] queries Meta de {0}: {1} linha(s) CBN. Colunas: {2}" -f $qsrc,$qd.Count,($qh -join ' | '))
  $Q_DAY=HdrLike $qh 'day'; if($Q_DAY -lt 0){ $Q_DAY=HdrLike $qh 'date' }
  $Q_CAMP=HdrLike $qh 'campaign name'; $Q_SET=HdrLike $qh 'ad set name'; if($Q_SET -lt 0){ $Q_SET=HdrLike $qh 'adset name' }; $Q_AD=HdrLike $qh 'ad name'
  $Q_SPEND=HdrLike $qh 'amount spent'; if($Q_SPEND -lt 0){ $Q_SPEND=HdrLike $qh '*amount spent*' }; if($Q_SPEND -lt 0){ $Q_SPEND=HdrLike $qh 'spend*' }
  $Q_IMP=HdrLike $qh 'impressions'; $Q_CLK=HdrLike $qh 'link clicks'; if($Q_CLK -lt 0){ $Q_CLK=HdrLike $qh '*link clicks*' }
  $Q_LPV=HdrLike $qh '*action landing page view*'; if($Q_LPV -lt 0){ $Q_LPV=HdrLike $qh '*landing page view*' }
  $Q_CID=HdrLike $qh 'campaign id'; $Q_SID=HdrLike $qh 'ad set id'; if($Q_SID -lt 0){ $Q_SID=HdrLike $qh 'adset id' }; $Q_AID=HdrLike $qh 'ad id'
  # ---- queries Google (se um dia tiver CBN no Google) ----
  $gd=@(); $G_DAY=-1
  try { $p=Join-Path $dataDir 'q_google.csv'; Get-Sheet $cfg.queriesId $cfg.googleGid $p; $t=@(Read-Csv $p); $gh=$t[0]
    $G_DAY=HdrLike $gh 'day'; $G_CAMP=HdrLike $gh 'campaign name'; $G_SET=HdrLike $gh 'ad group name'; $G_AD=HdrLike $gh 'ad name'
    $G_SPEND=HdrLike $gh '*cost*'; $G_IMP=HdrLike $gh 'impressions'; $G_CLK=HdrLike $gh 'clicks'
    $gd=@(CsvRows $t | Where-Object { $_.Count -gt $G_CAMP -and (Norm $_[$G_CAMP]) -match $must })
    Write-Host ("  [cbn] queries Google CBN: {0} linha(s)" -f $gd.Count) } catch { Write-Host "  [cbn] Google indisponivel" }
  $df=[string]$cfg.dateFrom
  $qd=@($qd | Where-Object { $_.Count -gt $Q_DAY -and (Norm $_[$Q_DAY]) -ge $df })
  if($G_DAY -ge 0){ $gd=@($gd | Where-Object { $_.Count -gt $G_DAY -and (Norm $_[$G_DAY]) -ge $df }) }
  $MS = BuildSets $qd $Q_CAMP $Q_SET $Q_AD
  $GS = if($gd.Count){ BuildSets $gd $G_CAMP $G_SET $G_AD } else { @{campSet=@();campDe=@{};adDe=@{};campAdToAdset=@{};campAdsetSet=@{};campAdsets=@{}} }
  # mapa de IDs (se a query tiver colunas de ID)
  $idC=@{}; $idS=@{}; $idA=@{}
  foreach($r in $qd){ $c=Norm $r[$Q_CAMP]; $s=Norm (Cell $r $Q_SET); $a=Norm (Cell $r $Q_AD)
    if($Q_CID -ge 0){ $x=Norm (Cell $r $Q_CID); if($x -ne ''){ $idC[$x]=$c } }
    if($Q_SID -ge 0){ $x=Norm (Cell $r $Q_SID); if($x -ne ''){ $idS[$x]=@($c,$s) } }
    if($Q_AID -ge 0){ $x=Norm (Cell $r $Q_AID); if($x -ne ''){ $idA[$x]=@($c,$s,$a) } } }
  # ---- grain (gasto/impr/cliques/LPV) ----
  $GR=@{}; $US=[string][char]31; $daySpend=@{}
  function CG($ch,$d,$c,$s,$a){ $k=$ch+$US+$d+$US+$c+$US+$s+$US+$a
    if(-not $GR.ContainsKey($k)){ $GR[$k]=[ordered]@{channel=$ch;date=$d;campaign=$c;adset=$s;ad=$a;spend=0.0;impr=0;clicks=0;lpv=0;leads=0;ldc=0} }; return $GR[$k] }
  foreach($r in $qd){ $d=Norm $r[$Q_DAY]; if($d -notmatch '^\d{4}-\d{2}-\d{2}$'){ continue }
    $c=Norm $r[$Q_CAMP]; $g=CG 'meta' $d $c (Norm (Cell $r $Q_SET)) (Norm (Cell $r $Q_AD))
    $sp=(MoneyBR (Cell $r $Q_SPEND))*$TAX; $g.spend+=$sp; $g.impr+=ToInt (Cell $r $Q_IMP); $g.clicks+=ToInt (Cell $r $Q_CLK); $g.lpv+=ToInt (Cell $r $Q_LPV)
    $dk="$d$US$c"; if(-not $daySpend.ContainsKey($dk)){ $daySpend[$dk]=0.0 }; $daySpend[$dk]+=$sp }
  foreach($r in $gd){ $d=Norm $r[$G_DAY]; if($d -notmatch '^\d{4}-\d{2}-\d{2}$'){ continue }
    $g=CG 'google' $d (Norm $r[$G_CAMP]) (Norm (Cell $r $G_SET)) (Norm (Cell $r $G_AD))
    $g.spend+=MoneyBR (Cell $r $G_SPEND); $g.impr+=ToInt (Cell $r $G_IMP); $g.clicks+=ToInt (Cell $r $G_CLK) }
  # ---- leads ----
  $p=Join-Path $dataDir 'leads.csv'; Get-Sheet $cfg.leadsId $cfg.leadsGid $p; $l=@(Read-Csv $p); $lh=$l[0]; $ldr=CsvRows $l
  $L_NAME=HdrLike $lh '*seu nome*'; $L_WA=HdrLike $lh '*whatsapp*'; $L_DATE=HdrLike $lh 'data'; $L_ST=HdrLike $lh 'status'
  $L_SRC=HdrLike $lh 'utm_source'; $L_MED=HdrLike $lh 'utm_medium'; $L_CAMP=HdrLike $lh 'utm_campaign'; $L_TERM=HdrLike $lh 'utm_term'; $L_CONT=HdrLike $lh 'utm_content'
  Write-Host ("  [cbn] leads: {0} linha(s); colunas nome={1} wa={2} data={3} status={4} utm_campaign={5}" -f $ldr.Count,$L_NAME,$L_WA,$L_DATE,$L_ST,$L_CAMP)
  $PQ=@( @('civil','*estado civil*','Estado civil'), @('nivel','*nivel de investidor*','Nível de investidor'), @('satisf','*satisfeito*','Satisfação com os investimentos'),
         @('dific','*principal dificuldade*','Principal dificuldade'), @('fin','*situacao financeira*','Situação financeira'),
         @('inv','*ja tem investido*','Quanto já tem investido'), @('mes','*investir por mes*','Quanto consegue investir/mês'), @('urg','*urgente*','Urgência (1 a 5)') )
  $qIdx=@(); foreach($q in $PQ){ $qIdx+= (HdrLike $lh $q[1]) }
  $leg=@(); for($i=0;$i -lt $PQ.Count;$i++){ $leg+= ,(New-Object System.Collections.Generic.List[string]) }
  $byWa=@{}; $nTest=0; $nOld=0; $kept=New-Object System.Collections.Generic.List[object]
  foreach($r in $ldr){ if($null -eq $r){ continue }
    $nm=Norm (Cell $r $L_NAME); $raw=Norm (Cell $r $L_DATE)
    $d=IsoDate $raw; if($d -eq ''){ $d=LeadDate $raw }; if($d -eq ''){ continue }
    if($d -lt $df){ $nOld++; continue }
    if($nm -match '(?i)teste|claude|pixel' -or ($nm -replace '[^\p{L}]','').Length -le 2){ $nTest++; continue }
    $wa=((Norm (Cell $r $L_WA)) -replace '\D',''); if($wa.Length -gt 11 -and $wa.StartsWith('55')){ $wa=$wa.Substring(2) }
    $st=Norm (Cell $r $L_ST); $comp= -not ((Deaccent $st) -like '*recuper*')
    $o=[pscustomobject]@{d=$d;raw=$raw;comp=$comp;r=$r}
    if($wa -ne ''){ if($byWa.ContainsKey($wa)){ $prev=$byWa[$wa]; if((-not $prev.comp -and $comp) -or ($prev.comp -eq $comp -and $raw -gt $prev.raw)){ $kept.Remove($prev) | Out-Null; $kept.Add($o); $byWa[$wa]=$o }; continue }; $byWa[$wa]=$o }
    $kept.Add($o) }
  $leadsDay=@{}; $resp=New-Object System.Collections.Generic.List[object]; $nPaid=0; $nAttr=0; $nId=0; $nComp=0; $srcTot=@{}
  foreach($o in $kept){ $r=$o.r; $d=$o.d
    $src=Norm (Cell $r $L_SRC); $med=Norm (Cell $r $L_MED); $camp=Norm (Cell $r $L_CAMP); $term=Norm (Cell $r $L_TERM); $cont=Norm (Cell $r $L_CONT)
    $paid = ($camp -ne '') -and ((IsPaid $src $med) -or ((Deaccent $src) -match '^(ig|fb|facebook|instagram|an|msg)$') -or ((Deaccent $med) -match 'paid|pago|cpc'))
    $ch=''; $at=$null
    if($paid){ $nPaid++
      $at=Attribute $camp $cont $term $MS; if($null -ne $at){ $ch='meta' } else { $at=Attribute $camp $cont $term $GS; if($null -ne $at){ $ch='google' } }
      if($null -eq $at -and $camp -match '^\d{6,}$'){ $nId++
        if($idA.ContainsKey($cont)){ $x=$idA[$cont]; $at=@{camp=$x[0];adset=$x[1];ad=$x[2]} }
        elseif($idS.ContainsKey($term)){ $x=$idS[$term]; $at=@{camp=$x[0];adset=$x[1];ad=$SENT} }
        elseif($idC.ContainsKey($camp)){ $at=@{camp=$idC[$camp];adset=$SENT;ad=$SENT} }
        else { $best=''; $bs=-1.0; foreach($k in $daySpend.Keys){ $pp=$k -split $US; if($pp[0] -eq $d -and $daySpend[$k] -gt $bs){ $bs=$daySpend[$k]; $best=$pp[1] } }
          if($best -eq '' -and $MS.campSet.Count){ $best=$MS.campSet[0] }
          if($best -ne ''){ $at=@{camp=$best;adset=$SENT;ad=$SENT} } }
        if($null -ne $at){ $ch='meta' } } }
    $kind = if(-not $paid){'org'} elseif($ch -ne ''){'attr'} else {'nattr'}
    if($ch -ne ''){ $nAttr++; $g=CG $ch $d $at.camp $at.adset $at.ad; $g.leads++; if($o.comp){ $g.ldc++ } }
    if($o.comp){ $nComp++ }
    if(-not $leadsDay.ContainsKey($d)){ $leadsDay[$d]=[ordered]@{date=$d;n=0;comp=0;paid=0;attr=0;org=0} }
    $x=$leadsDay[$d]; $x.n++; if($o.comp){ $x.comp++ }; if($paid){ $x.paid++ } else { $x.org++ }; if($ch -ne ''){ $x.attr++ }
    $sl = if($src -eq ''){ '(sem UTM)' } else { $src }; Bump $srcTot $sl
    $row=@($d, $(if($ch -eq 'meta'){'m'}elseif($ch -eq 'google'){'g'}elseif($paid){'p'}else{'o'}), $(if($o.comp){1}else{0}))
    for($i=0;$i -lt $PQ.Count;$i++){ $v=(Norm (Cell $r $qIdx[$i])) -replace '\s+',' '; if($v -eq ''){ $row+=-1; continue }
      if($v.Length -gt 90){ $v=$v.Substring(0,87)+'...' }
      $j=$leg[$i].IndexOf($v); if($j -lt 0){ $leg[$i].Add($v); $j=$leg[$i].Count-1 }; $row+=$j }
    $resp.Add($row) }
  $grainArr=@($GR.Values | Sort-Object { $_.date } | ForEach-Object { [pscustomobject]@{channel=$_.channel;date=$_.date;campaign=$_.campaign;adset=$_.adset;ad=$_.ad;spend=[math]::Round($_.spend,2);impr=$_.impr;clicks=$_.clicks;lpv=$_.lpv;leads=$_.leads;ldc=$_.ldc} })
  $qs=@(); for($i=0;$i -lt $PQ.Count;$i++){ $qs+=[pscustomobject]@{key=$PQ[$i][0];label=$PQ[$i][2];found=($qIdx[$i] -ge 0);opts=@($leg[$i])} }
  $sp=($grainArr | Measure-Object spend -Sum).Sum
  $payload=[pscustomobject]@{ label=$cfg.label; dateFrom=$df; querySrc=$qsrc; taxMultiplier=$TAX
    totals=[pscustomobject]@{ leads=$kept.Count; completas=$nComp; paid=$nPaid; attributed=$nAttr; idUtm=$nId; tests=$nTest; dupes=($ldr.Count-$kept.Count-$nTest-$nOld) }
    leadsDaily=@($leadsDay.Values | Sort-Object { $_.date } | ForEach-Object { [pscustomobject]$_ })
    sources=(DistArr $srcTot); questions=$qs; resp=@($resp | ForEach-Object { ,@($_) }); grain=$grainArr }
  Write-Host ("  [cbn] grain={0} gasto=R$ {1:N2} leads={2} (completas {3}) pagos={4} atribuidos={5} utm-ID={6} testes={7}" -f $grainArr.Count,$sp,$kept.Count,$nComp,$nPaid,$nAttr,$nId,$nTest)
  return ($payload | ConvertTo-Json -Depth 8 -Compress)
}
try { $jc=Build-Carboon $CBN; $parts.Add(('"cbn":'+$jc)); $funMeta.Add('{"key":"cbn","label":"Carboon (CBN & GPN)"}') }
catch { Write-Host ("AVISO: Carboon falhou: "+$_.Exception.Message+" @ "+$_.InvocationInfo.ScriptLineNumber) }
$nowIso=(Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
$nowBR=NowBR
$utf8=[System.Text.UTF8Encoding]::new($false)
$defaultKey=$FUNNELS[0].key
$out = 'window.SIP={"generatedAt":"'+$nowIso+'","generatedAtBR":"'+$nowBR+'","defaultFunnel":"'+$defaultKey+'","funnels":['+($funMeta -join ',')+'],"data":{'+($parts -join ',')+'}};'
[IO.File]::WriteAllText((Join-Path $root 'data.js'), $out, $utf8)
Write-Host ("OK  data.js escrito ({0} funis)  gerado {1}" -f $FUNNELS.Count,$nowBR)
