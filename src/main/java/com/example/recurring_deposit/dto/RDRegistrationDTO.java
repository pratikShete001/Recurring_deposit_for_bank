package com.example.recurring_deposit.dto;

import java.util.List;

import com.example.recurring_deposit.entity.Customer;
import com.example.recurring_deposit.entity.RDAccount;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import com.example.recurring_deposit.entity.Nominee;

public class RDRegistrationDTO {
	
	@NotNull(message = "Customer details are required")
	@Valid
    private Customer customer;
	@Valid
    private RDAccount rdAccount;
	@NotNull(message = "Nominee details are required")
	@Valid
    private Nominee nominee;
    
    private List<Customer> customers;
    private List<RDAccount> rdAccounts;
    private List<Nominee> nominees;

    public List<Customer> getCustomers() {
		return customers;
	}

	public void setCustomers(List<Customer> customers) {
		this.customers = customers;
	}

	public List<RDAccount> getRdAccounts() {
		return rdAccounts;
	}

	public void setRdAccounts(List<RDAccount> rdAccounts) {
		this.rdAccounts = rdAccounts;
	}

	public List<Nominee> getNominees() {
		return nominees;
	}

	public void setNominees(List<Nominee> nominees) {
		this.nominees = nominees;
	}

	public Customer getCustomer() {
        return customer;
    }

    public void setCustomer(Customer customer) {
        this.customer = customer;
    }

    public RDAccount getRdAccount() {
        return rdAccount;
    }

    public void setRdAccount(RDAccount rdAccount) {
        this.rdAccount = rdAccount;
    }

    public Nominee getNominee() {
        return nominee;
    }

    public void setNominee(Nominee nominee) {
        this.nominee = nominee;
    }

	
}