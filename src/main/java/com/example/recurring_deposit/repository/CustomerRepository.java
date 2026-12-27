package com.example.recurring_deposit.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.recurring_deposit.entity.Customer;

public interface CustomerRepository extends JpaRepository<Customer, Long> {
}
