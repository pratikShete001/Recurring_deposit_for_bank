package com.example.recurring_deposit;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.example.recurring_deposit.entity.*;
import com.example.recurring_deposit.repository.*;
import com.example.recurring_deposit.service.RDService;

@ExtendWith(MockitoExtension.class)
class RDServiceTest {

    @Mock CustomerRepository customerRepository;
    @Mock RDRepository rdRepository;
    @Mock NomineeRepository nomineeRepository;
    @Mock InstallmentRepository installmentRepository;

    @InjectMocks RDService rdService;

  
    private Installment dueOn(LocalDate date) {
        Installment inst = new Installment();
        inst.setDueDate(date);
        inst.setRdAccount(new RDAccount());
        when(installmentRepository.findById(1L)).thenReturn(Optional.of(inst));
        return inst;
    }

    @Test
    void tenDaysLateMeans500Fee() {
        dueOn(LocalDate.now().minusDays(10));
        assertEquals(BigDecimal.valueOf(500), rdService.pay(1L).getLateFee());
    }

    @Test
    void noFeeWhenPaidOnDueDate() {
        dueOn(LocalDate.now());
        assertEquals(BigDecimal.ZERO, rdService.pay(1L).getLateFee());
    }

    @Test
    void cannotPayTwice() {
        dueOn(LocalDate.now()).setPaidDate(LocalDate.now());
        assertThrows(IllegalArgumentException.class, () -> rdService.pay(1L));
    }
}