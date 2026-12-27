package com.example.recurring_deposit.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.recurring_deposit.entity.RDAccount;

public interface RDRepository extends JpaRepository<RDAccount, Long> {
	boolean existsByCustomerCustomerId(Long customerId);
	boolean existsByAccountNo(String accountNo);
}