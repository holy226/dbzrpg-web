# encoding: UTF-8
# 가나를 그대로 그리는 회귀·중복 when·빈 분기·탁점·엔딩 공백을 검사한다.
fixture = <<'RUBY'
when "x" #컨
  mozi_x = 35
  mozi_y = 0
when "x" #오
  mozi_x = 1
  mozi_y = 0
when "y" #트
  mozi_x = 36
  mozi_y = 0
when "z"
  mozi_x = 36
  mozi_y = 0
  dakuten = true
when ""
  mozi_x = 0
  mozi_y = 0
when "q" #존(출력안됨)
  mozi_x = 4
  mozi_y = listnoy
  suuzi_eigo = true
else
RUBY
fixture_map = WebImageText.read_map(fixture)
raise 'Image text parser regression' unless fixture_map['文字_Z3'] == {[35,0]=>'컨',[36,0]=>'트'} && fixture_map['数字英語'] == {[4,3]=>'존'}
ending_map = WebImageText.read_map("when \"_\"\n mozi_x = 43\n mozi_y = 0\nelse\n", true)
raise 'Image text ending blank regression' unless ending_map['文字_Z1_スタッフロール'][[43,0]] == ' '
puts '[web-patch] Image text parser probes passed (Korean/duplicate/blank/accent/ending)'
raise 'Image text atlas header regression' unless WebImageText::MAPS['数字英語'][[0,1]] == 'H' && WebImageText::MAPS['数字英語'][[1,1]] == 'P' && WebImageText::MAPS['数字英語'][[4,1]] == 'L' && WebImageText::MAPS['数字英語'][[5,1]] == 'V' && WebImageText::MAPS['数字英語'][[9,1]] == 'O'
puts '[web-patch] Image text atlas header probes passed (HP/KI/LV/NO)'

