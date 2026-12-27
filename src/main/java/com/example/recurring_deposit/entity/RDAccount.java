package com.example.recurring_deposit.entity;
import java.math.BigDecimal;
import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

@Entity
@Table(name = "rd_accounts")
public class RDAccount {
	
	    @Id
	    @GeneratedValue(strategy = GenerationType.IDENTITY)
	    private Long rdId;
	    
	    @NotBlank(message = "Account number is required")
	    @Column(unique = true)
	    private String accountNo;
	    
	    @NotNull(message = "Amount is required")
	    @Positive(message = "Amount must be positive")
	    private BigDecimal amount;
	    
	    @NotNull
	    private LocalDate rdDate;

	    @ManyToOne
	    @JoinColumn(name = "customer_id")
	    private Customer customer;
	    
	    private String status;
	    private LocalDate payableDate;
	    private BigDecimal refundAmount;

	    public String getStatus() {
	        return status;
	    }
	    public void setStatus(String status) {
	        this.status = status;
	    }
	    public LocalDate getPayableDate() {
	        return payableDate;
	    }
	    public void setPayableDate(LocalDate payableDate) {
	        this.payableDate = payableDate;
	    }
	    public BigDecimal getRefundAmount() {
	        return refundAmount;
	    }
	    public void setRefundAmount(BigDecimal refundAmount) {
	        this.refundAmount = refundAmount;
	    }
		public Long getRdId() {
			return rdId;
		}

		public void setRdId(Long rdId) {
			this.rdId = rdId;
		}

		public String getAccountNo() {
			return accountNo;
		}

		public void setAccountNo(String accountNo) {
			this.accountNo = accountNo;
		}

		public BigDecimal getAmount() {
			return amount;
		}

		public void setAmount(BigDecimal amount) {
			this.amount = amount;
		}

		public LocalDate getRdDate() {
			return rdDate;
		}

		public void setRdDate(LocalDate rdDate) {
			this.rdDate = rdDate;
		}

		public Customer getCustomer() {
			return customer;
		}

		public void setCustomer(Customer customer) {
			this.customer = customer;
		}

	   
	}

