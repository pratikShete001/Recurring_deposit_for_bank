package com.example.recurring_deposit.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.CrudOperations.entity.Student;
import com.example.recurring_deposit.dto.PassbookDTO;
import com.example.recurring_deposit.dto.RDRegistrationDTO;
import com.example.recurring_deposit.entity.Installment;
import com.example.recurring_deposit.service.RDService;

@RestController
@RequestMapping("/api/rd")
public class RDController {

    private final RDService rdService;

    public RDController(RDService rdService) {
        this.rdService = rdService;
    }

    @PostMapping("/register")
    public ResponseEntity<String> registerRD(@RequestBody RDRegistrationDTO dto) {

        rdService.registerRD(dto);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body("RD Registration Successful");
    }
    
    
    @GetMapping("/getAll")
    public ResponseEntity<List<RDRegistrationDTO>> getAllUsers() {

        List<RDRegistrationDTO> dto = rdService.getAllUsers();

        if (dto.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(dto);
    }
    @GetMapping("/get")
	public ResponseEntity<RDRegistrationDTO> getUser(@RequestParam Long id){
		RDRegistrationDTO dto = rdService.getUser(id);
		
		if(dto == null) {
			return ResponseEntity.status(HttpStatus.NOT_FOUND).body(null);
			// return ResponseEntity.notFound().build();
		}
		return ResponseEntity.ok(dto);
	}
    @PutMapping("/update")
    public ResponseEntity<String> updateRD(@RequestParam Long id,
                                           @RequestBody RDRegistrationDTO dto) {
        if (!rdService.updateRD(id, dto)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("RD not found");
        }
        return ResponseEntity.ok("RD updated");
    }
    @DeleteMapping("/delete")
    public ResponseEntity<String> deleteRD(@RequestParam Long id) {
        if (!rdService.deleteRD(id)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("RD not found");
        }
        return ResponseEntity.ok("RD deleted");
    }
    @PostMapping("/pay")
    public ResponseEntity<Installment> pay(@RequestParam Long installmentId) {
        return ResponseEntity.ok(rdService.pay(installmentId));
    }
    @GetMapping("/loanEligibility")
    public ResponseEntity<String> loanEligibility(@RequestParam Long id,
            @RequestParam Long guarantor1, @RequestParam Long guarantor2) {
        return ResponseEntity.ok(rdService.checkLoan(id, guarantor1, guarantor2));
    }
    @GetMapping("/passbook")
    public ResponseEntity<PassbookDTO> passbook(@RequestParam Long id) {
        return ResponseEntity.ok(rdService.passbook(id));
    }
    @GetMapping("/maturity")
    public ResponseEntity<String> maturity(@RequestParam Long id) {
        return ResponseEntity.ok(rdService.maturity(id));
    }
}