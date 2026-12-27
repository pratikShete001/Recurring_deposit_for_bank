package com.example.recurring_deposit.entity;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Pattern;

@Entity
@Table(name = "nominees")
public class Nominee {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long nomineeId;

    private String nomineeName;

    private String nomineeAddress;
    
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @Pattern(regexp = "\\d{12}", message = "Aadhaar must be 12 digits")
    private String nomineeAadhaar;
    
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @Pattern(regexp = "[A-Z]{5}[0-9]{4}[A-Z]", message = "Invalid PAN format")
    private String nomineePan;
    

    @ManyToOne
    @JoinColumn(name = "rd_id")
    private RDAccount rdAccount;

	public Long getNomineeId() {
		return nomineeId;
	}

	public void setNomineeId(Long nomineeId) {
		this.nomineeId = nomineeId;
	}

	public String getNomineeName() {
		return nomineeName;
	}

	public void setNomineeName(String nomineeName) {
		this.nomineeName = nomineeName;
	}

	public String getNomineeAddress() {
		return nomineeAddress;
	}

	public void setNomineeAddress(String nomineeAddress) {
		this.nomineeAddress = nomineeAddress;
	}

	public String getNomineeAadhaar() {
		return nomineeAadhaar;
	}

	public void setNomineeAadhaar(String nomineeAadhaar) {
		this.nomineeAadhaar = nomineeAadhaar;
	}

	public String getNomineePan() {
		return nomineePan;
	}

	public void setNomineePan(String nomineePan) {
		this.nomineePan = nomineePan;
	}

	public RDAccount getRdAccount() {
		return rdAccount;
	}

	public void setRdAccount(RDAccount rdAccount) {
		this.rdAccount = rdAccount;
	}
	public String getMaskedAadhaar() {
	    return mask(nomineeAadhaar);
	}

	public String getMaskedPan() {
	    return mask(nomineePan);
	}

	private String mask(String value) {
	    if (value == null || value.length() < 4) {
	        return null;
	    }
	    return "X".repeat(value.length() - 4) + value.substring(value.length() - 4);
	}

}
