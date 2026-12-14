# encoding: UTF-8
# 이 게임이 쓰는 Ruby 1.8 Precision의 정수/실수 변환을 Numeric에 복원한다.
class Numeric
  unless method_defined?(:prec_i)
    def prec_i
      to_i
    end
  end
  unless method_defined?(:prec_f)
    def prec_f
      to_f
    end
  end
end
raise "prec_i conversion failed" unless 7.9.prec_i == 7 && (-7.9).prec_i == -7 && 5.prec_i == 5
raise "prec_f conversion failed" unless 5.prec_f == 5.0 && 5.prec_f.is_a?(Float)
puts "[web-patch] Numeric prec_i/prec_f ready"
