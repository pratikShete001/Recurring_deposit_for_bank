package com.example.recurring_deposit.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.recurring_deposit.entity.Nominee;
import com.example.recurring_deposit.entity.RDAccount;

public interface NomineeRepository extends JpaRepository<Nominee, Long> {
	Optional<Nominee> findFirstByRdAccountRdId(Long rdId);
	void deleteByRdAccountRdId(Long rdId);
}