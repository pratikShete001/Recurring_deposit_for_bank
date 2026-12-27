package com.example.recurring_deposit.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.recurring_deposit.dto.PassbookDTO;
import com.example.recurring_deposit.dto.RDRegistrationDTO;
import com.example.recurring_deposit.entity.Customer;
import com.example.recurring_deposit.entity.Installment;
import com.example.recurring_deposit.entity.RDAccount;
import com.example.recurring_deposit.entity.Nominee;
import com.example.recurring_deposit.repository.CustomerRepository;
import com.example.recurring_deposit.repository.InstallmentRepository;
import com.example.recurring_deposit.repository.RDRepository;
import com.example.recurring_deposit.repository.NomineeRepository;

@Service
public class RDService {

    private final CustomerRepository customerRepository;
    private final RDRepository rdRepository;
    private final NomineeRepository nomineeRepository;
    private final InstallmentRepository installmentRepository;

    public RDService(
            CustomerRepository customerRepository,
            RDRepository rdRepository,
            NomineeRepository nomineeRepository,
            InstallmentRepository installmentRepository) {

        this.customerRepository = customerRepository;
        this.rdRepository = rdRepository;
        this.nomineeRepository = nomineeRepository;
        this.installmentRepository = installmentRepository;
    }

    @Transactional
    public void registerRD(RDRegistrationDTO dto) {
    	
    	if (dto.getRdAccount() == null) {
    	    throw new IllegalArgumentException("RD account details are required");
    	}
    	if (rdRepository.existsByAccountNo(dto.getRdAccount().getAccountNo())) {
    	    throw new IllegalArgumentException("Account number already exists");
    	}
        // Step 1: Customer Mapping

        Customer customer = new Customer();

        customer.setName(dto.getCustomer().getName());
        customer.setAddress(dto.getCustomer().getAddress());
        customer.setBirthDate(dto.getCustomer().getBirthDate());
        customer.setGender(dto.getCustomer().getGender());
        customer.setOccupation(dto.getCustomer().getOccupation());

        customerRepository.save(customer);


        // Step 2: RD Account Mapping

        RDAccount rdAccount = new RDAccount();

        rdAccount.setAccountNo(dto.getRdAccount().getAccountNo());
        rdAccount.setAmount(dto.getRdAccount().getAmount());
        rdAccount.setRdDate(dto.getRdAccount().getRdDate());

        rdAccount.setCustomer(customer);

        rdRepository.save(rdAccount);


        // Step 3: Nominee Mapping

        Nominee nominee = new Nominee();

        nominee.setNomineeName(dto.getNominee().getNomineeName());
        nominee.setNomineeAddress(dto.getNominee().getNomineeAddress());

        nominee.setRdAccount(rdAccount);
        nominee.setNomineeAadhaar(dto.getNominee().getNomineeAadhaar());
        nominee.setNomineePan(dto.getNominee().getNomineePan());
        nomineeRepository.save(nominee);
        
        for (int i = 0; i < 12; i++) {
            Installment inst = new Installment();
            inst.setDueDate(rdAccount.getRdDate().plusMonths(i));
            inst.setRdAccount(rdAccount);
            installmentRepository.save(inst);
        }
    }

    public List<RDRegistrationDTO> getAllUsers() {

        List<RDRegistrationDTO> dtoList = new ArrayList<>();

        List<RDAccount> rdAccounts = rdRepository.findAll();
        List<Nominee> nominees = nomineeRepository.findAll();

        for (RDAccount rd : rdAccounts) {

            RDRegistrationDTO dto = new RDRegistrationDTO();

            dto.setCustomer(rd.getCustomer());
            dto.setRdAccount(rd);

            for (Nominee nominee : nominees) {

                if (nominee.getRdAccount() != null &&
                    nominee.getRdAccount().getRdId()
                        .equals(rd.getRdId())) {

                    dto.setNominee(nominee);
                    break;
                }
            }

            dtoList.add(dto);
        }

        return dtoList;
    }

    public RDRegistrationDTO getUser(Long id) {
        RDAccount rd = rdRepository.findById(id).orElse(null);
        if (rd == null) {
            return null;
        }
        RDRegistrationDTO dto = new RDRegistrationDTO();
        dto.setCustomer(rd.getCustomer());
        dto.setRdAccount(rd);
        dto.setNominee(nomineeRepository.findFirstByRdAccountRdId(id).orElse(null));
        return dto;
    }
    @Transactional
    public boolean updateRD(Long id, RDRegistrationDTO dto) {
        RDAccount rd = rdRepository.findById(id).orElse(null);
        
        if (rd == null) {
            return false;
        }
        if ("CLOSED".equals(rd.getStatus())) {
            throw new IllegalArgumentException("Closed RD cannot be changed");
        }
        Customer customer = rd.getCustomer();
        customer.setName(dto.getCustomer().getName());
        customer.setAddress(dto.getCustomer().getAddress());
        customer.setBirthDate(dto.getCustomer().getBirthDate());
        customer.setGender(dto.getCustomer().getGender());
        customer.setOccupation(dto.getCustomer().getOccupation());

        Nominee nominee = nomineeRepository.findFirstByRdAccountRdId(id).orElse(null);
        if (nominee != null) {
            nominee.setNomineeName(dto.getNominee().getNomineeName());
            nominee.setNomineeAddress(dto.getNominee().getNomineeAddress());
            if (dto.getNominee().getNomineeAadhaar() != null) {
                nominee.setNomineeAadhaar(dto.getNominee().getNomineeAadhaar());
            }
            if (dto.getNominee().getNomineePan() != null) {
                nominee.setNomineePan(dto.getNominee().getNomineePan());
            }
        }
        return true;
    }
    @Transactional
    public boolean deleteRD(Long id) {
        RDAccount rd = rdRepository.findById(id).orElse(null);
        if (rd == null) {
            return false;
        }
        if ("CLOSED".equals(rd.getStatus())) {
            throw new IllegalArgumentException("Closed RD cannot be changed");
        }
        Customer customer = rd.getCustomer();

        nomineeRepository.deleteByRdAccountRdId(id);
        installmentRepository.deleteByRdAccountRdId(id);
        rdRepository.delete(rd);

        // customer che dusre RD nasel tarach delete kar
        if (!rdRepository.existsByCustomerCustomerId(customer.getCustomerId())) {
            customerRepository.delete(customer);
        }
        return true;
    }
    @Transactional
    public Installment pay(Long installmentId) {
        Installment inst = installmentRepository.findById(installmentId)
                .orElseThrow(() -> new IllegalArgumentException("Installment not found"));
        if (inst.getPaidDate() != null) {
            throw new IllegalArgumentException("Installment already paid");
        }
        LocalDate today = LocalDate.now();
        long lateDays = Math.max(0, ChronoUnit.DAYS.between(inst.getDueDate(), today));
        inst.setPaidDate(today);
        inst.setLateFee(BigDecimal.valueOf(50 * lateDays));
        return inst;
    }
    public String checkLoan(Long id, Long g1, Long g2) {
        RDAccount rd = rdRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("RD not found"));

        if (rd.getRdDate().plusMonths(6).isAfter(LocalDate.now())) {
            return "Not eligible: RD is less than 6 months old";
        }
        if (installmentRepository.existsByRdAccountRdIdAndPaidDateIsNullAndDueDateBefore(id, LocalDate.now())) {
            return "Not eligible: installments are overdue";
        }
        if (g1.equals(g2) || g1.equals(id) || g2.equals(id)
                || !rdRepository.existsById(g1) || !rdRepository.existsById(g2)) {
            return "Not eligible: two different RD holders required as guarantors";
        }

        return switch (rd.getAmount().stripTrailingZeros().toPlainString()) {
            case "1000" -> "Eligible: up to 10000";
            case "2000" -> "Eligible: up to 20000";
            case "3000" -> "Eligible: 30000 to 50000";
            default -> "No loan rule for this RD amount";
        };
    }
    public PassbookDTO passbook(Long id) {
        RDAccount rd = rdRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("RD not found"));

        List<PassbookDTO.Row> rows = new ArrayList<>();
        int paid = 0;
        BigDecimal lateFee = BigDecimal.ZERO;

        for (Installment i : installmentRepository.findByRdAccountRdIdOrderByDueDate(id)) {
            rows.add(new PassbookDTO.Row(i.getInstallmentId(), i.getDueDate(),
                    i.getPaidDate(), i.getLateFee()));
            if (i.getPaidDate() != null) {
                paid++;
                lateFee = lateFee.add(i.getLateFee());
            }
        }
        BigDecimal deposit = rd.getAmount().multiply(BigDecimal.valueOf(paid));
        return new PassbookDTO(paid, deposit, lateFee, rows);
    }
    public String maturity(Long id) {
        RDAccount rd = rdRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("RD not found"));
        if ("CLOSED".equals(rd.getStatus())) {
            throw new IllegalArgumentException("RD is closed");
        }
        if (LocalDate.now().isBefore(rd.getRdDate().plusMonths(12))
                || installmentRepository.countByRdAccountRdIdAndPaidDateIsNotNull(id) < 12) {
            throw new IllegalArgumentException("RD not matured yet");
        }
        BigDecimal deposit = rd.getAmount().multiply(BigDecimal.valueOf(12));
        BigDecimal interest = rd.getAmount()
                .multiply(BigDecimal.valueOf(78 * 14))
                .divide(BigDecimal.valueOf(1200), 2, RoundingMode.HALF_UP);

        return "Deposit " + deposit + ", interest " + interest
                + ", maturity amount " + deposit.add(interest);
    }
}