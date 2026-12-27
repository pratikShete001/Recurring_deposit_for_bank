package com.example.recurring_deposit.repository;
import java.time.LocalDate;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import com.example.recurring_deposit.entity.Installment;

public interface InstallmentRepository extends JpaRepository<Installment, Long> {
    void deleteByRdAccountRdId(Long rdId);
    boolean existsByRdAccountRdIdAndPaidDateIsNullAndDueDateBefore(Long rdId, LocalDate date);
    List<Installment> findByRdAccountRdIdOrderByDueDate(Long rdId);
	int countByRdAccountRdIdAndPaidDateIsNotNull(Long id);
}
