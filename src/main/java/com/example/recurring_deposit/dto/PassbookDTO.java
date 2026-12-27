package com.example.recurring_deposit.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record PassbookDTO(int paidCount, BigDecimal totalDeposit,
                          BigDecimal totalLateFee, List<Row> installments) {

    public record Row(Long installmentId, LocalDate dueDate,
                      LocalDate paidDate, BigDecimal lateFee) {}
}