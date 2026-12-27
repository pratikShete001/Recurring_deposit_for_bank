package com.example.recurring_deposit.entity;

import java.math.BigDecimal;
import java.time.LocalDate;
import jakarta.persistence.*;

@Entity
@Table(name = "installments")
public class Installment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long installmentId;
    private LocalDate dueDate;
    private LocalDate paidDate;   // null म्हणजे भरलेला नाही
    private BigDecimal lateFee;

    @ManyToOne
    @JoinColumn(name = "rd_id")
    private RDAccount rdAccount;

	public Long getInstallmentId() {
		return installmentId;
	}

	public void setInstallmentId(Long installmentId) {
		this.installmentId = installmentId;
	}

	public LocalDate getDueDate() {
		return dueDate;
	}

	public void setDueDate(LocalDate dueDate) {
		this.dueDate = dueDate;
	}

	public LocalDate getPaidDate() {
		return paidDate;
	}

	public void setPaidDate(LocalDate paidDate) {
		this.paidDate = paidDate;
	}

	public BigDecimal getLateFee() {
		return lateFee;
	}

	public void setLateFee(BigDecimal lateFee) {
		this.lateFee = lateFee;
	}

	public RDAccount getRdAccount() {
		return rdAccount;
	}

	public void setRdAccount(RDAccount rdAccount) {
		this.rdAccount = rdAccount;
	}
    
    
}
