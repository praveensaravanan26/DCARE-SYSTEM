package com.dcare;

import com.dcare.config.JwtTokenProvider;
import com.dcare.controller.*;
import com.dcare.dto.RegisterRequest;
import com.dcare.exception.InvalidOperationException;
import com.dcare.model.ClaimDocument;
import com.dcare.model.Policy;
import com.dcare.model.Role;
import com.dcare.model.User;
import com.dcare.repository.ClaimDocumentRepository;
import com.dcare.repository.PolicyRepository;
import com.dcare.repository.UserRepository;
import com.dcare.service.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.lang.reflect.Method;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DcareSecurityAndServiceTests {

    @Mock
    private PolicyRepository policyRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private ClaimDocumentRepository claimDocumentRepository;
    @Mock
    private ClaimService claimService;
    @Mock
    private DocumentService documentService;
    @Mock
    private AuditService auditService;
    @Mock
    private RedisTemplate<String, Object> redisTemplate;
    @Mock
    private ValueOperations<String, Object> valueOperations;

    private JwtTokenProvider jwtTokenProvider;

    @BeforeEach
    void setUp() {
        jwtTokenProvider = new JwtTokenProvider();
        ReflectionTestUtils.setField(jwtTokenProvider, "jwtSecret",
                "dcare_unit_test_jwt_secret_key_2026_must_be_at_least_32_bytes_long");
        ReflectionTestUtils.setField(jwtTokenProvider, "jwtExpirationMs", 3600000L);
    }

    @Test
    void policyControllerDoesNotLeakAllPoliciesWhenCustomerHasNone() {
        UUID customerId = UUID.randomUUID();
        User customer = User.builder()
                .id(customerId)
                .email("newcustomer@dcare.local")
                .role(Role.ROLE_CUSTOMER)
                .build();

        when(userRepository.findByEmail("newcustomer@dcare.local")).thenReturn(Optional.of(customer));
        when(policyRepository.findByCustomerId(customerId)).thenReturn(Collections.emptyList());

        PolicyController controller = new PolicyController(policyRepository, userRepository);
        ResponseEntity<List<Policy>> response = controller.getPolicies("newcustomer@dcare.local");

        assertNotNull(response.getBody());
        assertTrue(response.getBody().isEmpty(), "Customer with no policies must receive empty list, never all policies");
        verify(policyRepository, never()).findAll();
    }

    @Test
    void authServiceBlocksAdminSelfRegistrationAndHoldsStaffPending() {
        TokenBlacklistService blacklistService = new TokenBlacklistService(redisTemplate);
        AuthService authService = new AuthService(
                userRepository, new BCryptPasswordEncoder(), jwtTokenProvider, blacklistService, auditService);

        RegisterRequest adminReq = new RegisterRequest();
        adminReq.setEmail("hacker@dcare.local");
        adminReq.setPassword("Pass@123");
        adminReq.setFullName("Unauthorized Admin");
        adminReq.setRole(Role.ROLE_ADMIN);

        when(userRepository.existsByEmail("hacker@dcare.local")).thenReturn(false);
        assertThrows(InvalidOperationException.class, () -> authService.register(adminReq));

        RegisterRequest officerReq = new RegisterRequest();
        officerReq.setEmail("new.officer@dcare.local");
        officerReq.setPassword("Pass@123");
        officerReq.setFullName("New Officer");
        officerReq.setRole(Role.ROLE_CLAIM_OFFICER);

        when(userRepository.existsByEmail("new.officer@dcare.local")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(UUID.randomUUID());
            return u;
        });

        var res = authService.register(officerReq);
        assertNull(res.getToken(), "Pending staff must not receive a JWT before admin approval");
        assertEquals(Boolean.FALSE, res.getIsApproved());
    }

    @Test
    void jwtTokenProviderAndRedisBlacklistLifecycle() {
        UUID userId = UUID.randomUUID();
        String token = jwtTokenProvider.generateToken(userId, "officer@dcare.local", "ROLE_CLAIM_OFFICER");

        assertTrue(jwtTokenProvider.validateToken(token));
        assertEquals("officer@dcare.local", jwtTokenProvider.getEmailFromJWT(token));
        assertEquals("ROLE_CLAIM_OFFICER", jwtTokenProvider.getRoleFromJWT(token));
        assertTrue(jwtTokenProvider.getRemainingValidityMs(token) > 0);

        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(redisTemplate.hasKey("dcare:jwt:blacklist:" + token)).thenReturn(true);

        TokenBlacklistService blacklistService = new TokenBlacklistService(redisTemplate);
        blacklistService.revokeToken(token, jwtTokenProvider.getRemainingValidityMs(token));

        verify(valueOperations).set(eq("dcare:jwt:blacklist:" + token), eq("revoked"), anyLong(), any());
        assertTrue(blacklistService.isRevoked(token));
    }

    @Test
    void documentDownloadEnforcesClaimOwnershipCheck() {
        UUID docId = UUID.randomUUID();
        UUID claimId = UUID.randomUUID();
        User customer = User.builder().id(UUID.randomUUID()).email("cust@dcare.local").role(Role.ROLE_CUSTOMER).build();
        ClaimDocument doc = ClaimDocument.builder().id(docId).claimId(claimId).filePath("/tmp/missing.pdf").build();

        when(userRepository.findByEmail("cust@dcare.local")).thenReturn(Optional.of(customer));
        when(claimDocumentRepository.findById(docId)).thenReturn(Optional.of(doc));
        when(claimService.getClaimById(claimId, customer))
                .thenThrow(new InvalidOperationException("You are not authorized to view this claim."));

        DocumentController controller = new DocumentController(documentService, claimService, claimDocumentRepository, userRepository);
        assertThrows(InvalidOperationException.class, () -> controller.downloadDocument(docId, "cust@dcare.local"));
    }

    @Test
    void staffOnlyEndpointsDeclarePreAuthorizeGuards() throws NoSuchMethodException {
        Method evalMethod = ClaimController.class.getMethod("evaluateClaimRisk", UUID.class, String.class);
        Method correctMethod = ClaimController.class.getMethod("correctField", UUID.class, com.dcare.dto.FieldCorrectionRequest.class, String.class);

        assertNotNull(evalMethod.getAnnotation(PreAuthorize.class), "evaluateClaimRisk must require staff role");
        assertNotNull(correctMethod.getAnnotation(PreAuthorize.class), "correctField must require staff role");
        assertNotNull(AnalyticsController.class.getAnnotation(PreAuthorize.class), "AnalyticsController must require staff role");
        assertNotNull(AuditLogController.class.getAnnotation(PreAuthorize.class), "AuditLogController must require staff role");
    }

    @Test
    void aiIntegrationServiceThrowsOnUnreachableOcrInsteadOfFakingSuccess() {
        AiIntegrationService aiService = new AiIntegrationService();
        ReflectionTestUtils.setField(aiService, "aiServiceUrl", "http://127.0.0.1:19999");

        assertThrows(RuntimeException.class, () -> aiService.processDocumentOcr("/tmp/nonexistent.pdf", "CLAIM_FORM"));
    }
}
